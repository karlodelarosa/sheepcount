"use client";

import { CalendarDays } from "lucide-react";
import { AddBibleStudyGroupDialog } from "@/app/(protected)/bible-study/_components/add-bible-group-dialog";
import { Button } from "@/components/ui/button";
import type { BibleStudyGroup } from "@/lib/supabase/bible-study";

export function HouseholdStudyCard({
  group,
  householdId,
}: {
  group?: BibleStudyGroup;
  householdId: string;
}) {
  const schedule = group
    ? [group.meetingDay.trim(), group.meetingTime.trim()]
        .filter(Boolean)
        .join(" at ")
    : "";
  const statusLabels = {
    paused: "Paused",
    completed: "Completed",
    cancelled: "Cancelled",
  };

  return (
    <section
      aria-label="Bible study schedule"
      className="rounded-2xl border border-green-200 bg-green-50/60 p-5 dark:border-green-900 dark:bg-green-950/30"
    >
      <div className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
          <CalendarDays className="size-8" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-slate-600 dark:text-zinc-300">
            Bible Study Group
          </h2>
          <p className="mt-1 text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            {group ? schedule || "Schedule not set" : "No study group yet"}
          </p>
          {group && group.status !== "active" && (
            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-zinc-300">
              {statusLabels[group.status]}
            </p>
          )}
        </div>
      </div>
      {group?.statusNotes && group.status !== "active" && (
        <p className="mt-3 text-sm text-slate-600 dark:text-zinc-300">
          {group.statusNotes}
        </p>
      )}
      {!group && (
        <AddBibleStudyGroupDialog defaultHouseholdId={householdId}>
          <Button variant="outline" size="sm" className="mt-4 rounded-xl">
            Start Bible Study
          </Button>
        </AddBibleStudyGroupDialog>
      )}
    </section>
  );
}
