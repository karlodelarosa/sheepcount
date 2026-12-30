"use client";

import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import {
  createSigning,
  formatSigningDate,
  getMinistrySigningStatus,
  getSigningUntil,
  MINISTRY_SIGNING_COLORS,
  MINISTRY_SIGNING_LABELS,
} from "@/lib/ministry-signing";
import type { WorkMinistryMember } from "@/lib/supabase/work-ministries";
import { cn } from "@/lib/utils";
import { useSigningActions } from "../_lib/use-signing-actions";

export function MinistrySigningMenu({
  member,
  personName,
}: {
  member: WorkMinistryMember;
  personName: string;
}) {
  const { isSaving } = useGroupsMinistry();
  const apply = useSigningActions();
  const status = getMinistrySigningStatus(member);
  const label = MINISTRY_SIGNING_LABELS[status];
  const until = getSigningUntil();
  const canSign = status !== "signed" || until > (member.memberUntil ?? "");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={isSaving}
        aria-label={`${label}. Change signing for ${personName}`}
        className={cn(
          "flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
          MINISTRY_SIGNING_COLORS[status],
        )}
      >
        {status === "signed" && member.memberUntil
          ? `Signed until ${formatSigningDate(member.memberUntil)}`
          : label}
        <ChevronDown className="size-3.5 opacity-60" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canSign && (
          <DropdownMenuItem
            onClick={() =>
              void apply(
                [member],
                createSigning(until),
                `${personName} signed until ${formatSigningDate(until)}`,
              )
            }
          >
            Signed until {formatSigningDate(until)}
          </DropdownMenuItem>
        )}
        {status === "signed" ? (
          <>
            {canSign && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onClick={() =>
                void apply(
                  [member],
                  {
                    memberUntil: null,
                    signedOn: null,
                    notRenewed: false,
                    servesWhenFree: false,
                  },
                  `Signing removed for ${personName}`,
                )
              }
            >
              Remove signing
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() =>
                void apply(
                  [member],
                  {
                    memberUntil: member.memberUntil,
                    signedOn: member.signedOn,
                    notRenewed: false,
                    servesWhenFree: !member.servesWhenFree,
                  },
                  member.servesWhenFree
                    ? `${personName} is a regular again`
                    : `${personName} serves when free`,
                )
              }
            >
              {member.servesWhenFree ? "Change to regular" : "Serves when free"}
            </DropdownMenuItem>
            {!member.servesWhenFree && (
              <DropdownMenuItem
                onClick={() =>
                  void apply(
                    [member],
                    {
                      memberUntil: member.memberUntil,
                      signedOn: member.signedOn,
                      notRenewed: !member.notRenewed,
                      servesWhenFree: false,
                    },
                    member.notRenewed
                      ? `${personName} is no longer marked as not renewed`
                      : `${personName} marked as not renewed`,
                  )
                }
              >
                {member.notRenewed
                  ? "Clear “Not renewed”"
                  : "Mark as not renewed"}
              </DropdownMenuItem>
            )}
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
