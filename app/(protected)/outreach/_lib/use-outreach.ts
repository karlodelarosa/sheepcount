"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useTenant } from "@/app/providers/tenant-provider";
import { usePeople } from "@/lib/people";
import { createClient } from "@/lib/supabase/client";
import {
  deleteOutreachContact,
  fetchOutreach,
  findOutreachMatches,
  mergeOutreachContacts,
  moveOutreachContactToPeople,
  recordOutreach,
  saveOutreachCampaign,
  updateOutreachContact,
  type OutreachCampaignInput,
  type OutreachContactInput,
  type OutreachData,
  type OutreachResolution,
  type OutreachSaveResult,
  type RecordOutreachInput,
} from "@/lib/supabase/outreach";
import { getOrganizationId } from "@/lib/supabase/tenant";

export type OutreachActions = {
  record: (input: RecordOutreachInput) => Promise<OutreachSaveResult | null>;
  updateContact: (id: string, input: OutreachContactInput) => Promise<boolean>;
  moveToPeople: (
    id: string,
    resolution?: Pick<OutreachResolution, "personId" | "allowDuplicate">,
  ) => Promise<OutreachSaveResult | null>;
  mergeContacts: (keepId: string, removeId: string) => Promise<boolean>;
  removeContact: (id: string) => Promise<boolean>;
  saveCampaign: (input: OutreachCampaignInput, id?: string) => Promise<boolean>;
};

const EMPTY: OutreachData = { campaigns: [], contacts: [], encounters: [] };

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong. Please try again.";
}

export function useOutreach(enabled: boolean) {
  const { tenant } = useTenant();
  const { refreshPeople } = usePeople();
  const supabase = useMemo(() => createClient(), []);
  const organizationId = getOrganizationId(tenant);

  const [data, setData] = useState<OutreachData>(EMPTY);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [isSaving, setIsSaving] = useState(false);

  const refresh = useCallback(async () => {
    if (!organizationId || !enabled) return;
    try {
      setData(await fetchOutreach(supabase, organizationId));
      setStatus("ready");
    } catch (error) {
      console.error("Failed to load outreach:", error);
      // Keep what is on screen if only a refresh failed.
      setStatus(current => (current === "ready" ? current : "error"));
      toast.error("Failed to load outreach", {
        description: getErrorMessage(error),
      });
    }
  }, [enabled, organizationId, supabase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const run = useCallback(
    async <T>(
      failure: string,
      action: (orgId: string) => Promise<T>,
    ): Promise<T | null> => {
      if (!organizationId) return null;
      setIsSaving(true);
      try {
        const result = await action(organizationId);
        await refresh();
        return result;
      } catch (error) {
        toast.error(failure, { description: getErrorMessage(error) });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refresh],
  );

  const actions = useMemo<OutreachActions>(
    () => ({
      record: async input => {
        const result = await run("Failed to save meeting", orgId =>
          recordOutreach(supabase, orgId, input),
        );
        if (result?.status === "saved") toast.success("Meeting recorded");
        return result;
      },
      updateContact: async (id, input) => {
        const matches = await run("Failed to save changes", async orgId => {
          await updateOutreachContact(supabase, id, input);
          // The edit is saved, so a failed check must not report a failure.
          return findOutreachMatches(supabase, orgId, id, input).catch(
            () => [],
          );
        });
        if (!matches) return false;
        const sameDetails = matches.find(match =>
          match.reasons.some(reason => reason !== "name"),
        );
        if (sameDetails) {
          toast.warning("Saved, but this may be a duplicate", {
            description: `${sameDetails.name} has the same contact details.`,
          });
        } else {
          toast.success("Changes saved");
        }
        return true;
      },
      moveToPeople: async (id, resolution) => {
        const result = await run("Failed to move to People", () =>
          moveOutreachContactToPeople(supabase, id, resolution),
        );
        if (result?.status === "saved") {
          await refreshPeople();
          toast.success(
            resolution?.personId ? "Linked to People" : "Added to People",
          );
        }
        return result;
      },
      mergeContacts: async (keepId, removeId) => {
        const result = await run("Failed to merge contacts", async () => {
          await mergeOutreachContacts(supabase, keepId, removeId);
          return true;
        });
        if (result) toast.success("Contacts merged");
        return result === true;
      },
      removeContact: async id => {
        const result = await run("Failed to delete contact", async () => {
          await deleteOutreachContact(supabase, id);
          return true;
        });
        if (result) toast.success("Contact deleted");
        return result === true;
      },
      saveCampaign: async (input, id) => {
        const result = await run("Failed to save campaign", async orgId => {
          await saveOutreachCampaign(supabase, orgId, input, id);
          return true;
        });
        if (result) toast.success(id ? "Campaign updated" : "Campaign created");
        return result === true;
      },
    }),
    [refreshPeople, run, supabase],
  );

  return { data, status, isSaving, refresh, actions };
}
