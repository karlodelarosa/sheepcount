"use client";

import { toast } from "sonner";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import type { MinistrySigning } from "@/lib/ministry-signing";

type SigningMember = MinistrySigning & { id: string };

/** Saves a signing change for one or more people, with a way back. */
export function useSigningActions() {
  const { saveMinistrySigning } = useGroupsMinistry();

  return async function apply(
    members: readonly SigningMember[],
    signing: MinistrySigning,
    message: string,
  ): Promise<boolean> {
    const previous = members.map(
      ({ id, memberUntil, signedOn, notRenewed, servesWhenFree }) => ({
        membershipIds: [id],
        signing: { memberUntil, signedOn, notRenewed, servesWhenFree },
      }),
    );
    const saved = await saveMinistrySigning([
      { membershipIds: members.map(member => member.id), signing },
    ]);
    if (saved)
      toast.success(message, {
        action: {
          label: "Undo",
          onClick: () => void saveMinistrySigning(previous),
        },
      });
    return saved;
  };
}
