"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import {
  challengeToInput,
  createOrganizationChallenge,
  loadOrganizationChallenges,
  updateOrganizationChallenge,
  type ManagedChallengeSchedule,
  type OrganizationChallenge,
} from "@/lib/supabase/circles-challenges";
import { CreateChallengeDialog } from "./create-challenge-dialog";
import { OrganizationChallengesList } from "./organization-challenges-list";

export function OrganizationChallenges({
  organizationId,
}: {
  organizationId: string;
}) {
  const client = useMemo(() => createClient(), []);
  const [schedule, setSchedule] = useState<ManagedChallengeSchedule | null>(
    null,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<OrganizationChallenge | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSchedule(await loadOrganizationChallenges(client, organizationId));
      setError("");
    } catch (cause) {
      setError((cause as { message?: string })?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  }, [client, organizationId]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <>
      <OrganizationChallengesList
        schedule={schedule}
        loading={loading}
        error={error}
        onEdit={challenge => {
          setEditing(challenge);
          setOpen(true);
        }}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={() => void load()}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh
            </Button>
            <Button
              size="sm"
              disabled={loading || Boolean(error)}
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <Plus className="size-4" aria-hidden="true" />
              Create challenge
            </Button>
          </>
        }
      />
      {open && (
        <CreateChallengeDialog
          key={editing?.id ?? "create"}
          open={open}
          onOpenChange={setOpen}
          initialInput={editing ? challengeToInput(editing) : undefined}
          onCreate={async input => {
            if (editing) {
              await updateOrganizationChallenge(
                client,
                organizationId,
                editing.id,
                input,
              );
              toast.success("Challenge updated");
            } else {
              await createOrganizationChallenge(client, organizationId, input);
              toast.success("Challenge published for your organization");
            }
            await load();
          }}
        />
      )}
    </>
  );
}
