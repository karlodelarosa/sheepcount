"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import {
  loadManagedRewards,
  saveOrganizationReward,
  setRewardsSettings,
  type ManagedRewards,
  type RewardInput,
  type RewardRule,
} from "@/lib/supabase/circles-rewards";
import { RewardsPanel } from "./rewards-panel";
import { RewardShopAdmin } from "./reward-shop-admin";
import { RewardsLayout } from "./rewards-layout";
import { RewardDialog } from "./reward-dialog";

export function OrganizationRewards({
  organizationId,
}: {
  organizationId: string;
}) {
  const [section, setSection] = useState("shop");
  const [shopTab, setShopTab] = useState("catalog");
  const client = useMemo(() => createClient(), []);
  const [data, setData] = useState<ManagedRewards | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<{ editing: RewardRule | null } | null>(
    null,
  );
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await loadManagedRewards(client, organizationId));
      setError("");
    } catch (cause) {
      setError(
        (cause as { message?: string }).message ||
          "Could not load rewards. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [client, organizationId]);
  useEffect(() => {
    void load();
  }, [load]);
  const toggle = async (enabled: boolean, personal: boolean) => {
    if (busy) return;
    setBusy(true);
    try {
      await setRewardsSettings(client, organizationId, enabled, personal);
      await load();
      toast.success("Reward settings saved");
    } catch (cause) {
      toast.error("Could not save reward settings", {
        description: (cause as { message?: string }).message,
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <RewardsLayout
      section={section}
      onSectionChange={setSection}
      shopTab={shopTab}
      onShopTabChange={setShopTab}
      shop={
        <RewardShopAdmin
          organizationId={organizationId}
          tab={shopTab}
          onTabChange={setShopTab}
        />
      }
      personal={
        <>
          <RewardsPanel
            data={data}
            loading={loading}
            busy={busy}
            error={error}
            onRefresh={() => void load()}
            onToggle={(enabled, personal) => void toggle(enabled, personal)}
            onCreate={() => setDialog({ editing: null })}
            onEdit={rule => setDialog({ editing: rule })}
          />
          {dialog && data && (
            <RewardDialog
              levels={data.levels}
              editing={dialog.editing}
              onClose={() => setDialog(null)}
              onSave={async (input: RewardInput) => {
                await saveOrganizationReward(
                  client,
                  organizationId,
                  input,
                  dialog.editing?.id ?? null,
                );
                toast.success(
                  dialog.editing
                    ? "Reward updated"
                    : "Organization reward created",
                );
                await load();
              }}
            />
          )}
        </>
      }
    />
  );
}
