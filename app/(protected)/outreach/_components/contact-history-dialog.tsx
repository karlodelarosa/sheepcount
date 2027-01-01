"use client";

import { CalendarDays, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type {
  OutreachContact,
  OutreachEncounter,
} from "@/lib/supabase/outreach";
import { formatOutreachDate } from "../_lib/summary";

export function ContactHistoryDialog({
  contact,
  encounters,
  campaignNames,
  personNames,
  onClose,
  onLogMeeting,
}: {
  contact: OutreachContact;
  encounters: OutreachEncounter[];
  campaignNames: Map<string, string>;
  personNames: Map<string, string>;
  onClose: () => void;
  onLogMeeting: () => void;
}) {
  const details = [
    ["Phone", contact.phone],
    ["Social media", contact.socialContact],
    ["Email", contact.email],
    ["Campus or place", contact.place],
    ["Follow-up", contact.wantsFollowUp ? "Agreed to be contacted" : ""],
  ];

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/60 dark:border-zinc-700/60 sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{contact.name}</DialogTitle>
          <DialogDescription>
            {encounters.length}{" "}
            {encounters.length === 1 ? "meeting" : "meetings"} recorded
          </DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 rounded-xl border border-border/80 p-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="break-words text-sm font-medium text-foreground">
                {value || "—"}
              </dd>
            </div>
          ))}
        </dl>

        <ol aria-label="Meetings" className="space-y-2">
          {encounters.map(encounter => (
            <li
              key={encounter.id}
              className="flex gap-3 rounded-xl border border-border/80 p-3"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
                <CalendarDays className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-foreground">
                  {formatOutreachDate(encounter.metOn)}
                </p>
                <p className="break-words text-muted-foreground">
                  {[
                    encounter.campaignId
                      ? campaignNames.get(encounter.campaignId)
                      : "No campaign",
                    encounter.metByPersonId
                      ? `Met by ${personNames.get(encounter.metByPersonId) ?? "a former member"}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {encounter.notes ? (
                  <p className="mt-1 whitespace-pre-wrap break-words text-foreground">
                    {encounter.notes}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>

        <div className="flex justify-end">
          <Button
            type="button"
            variant="accent"
            className="rounded-xl"
            onClick={onLogMeeting}
          >
            <Plus />
            Log meeting
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
