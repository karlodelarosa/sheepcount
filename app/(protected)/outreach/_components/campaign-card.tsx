import { CalendarDays, MapPin, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { OutreachCampaign } from "@/lib/supabase/outreach";
import { cn } from "@/lib/utils";
import { formatOutreachDate, type CampaignProgress } from "../_lib/summary";

export function CampaignCard({
  campaign,
  progress,
  selected,
  onSelect,
  onEdit,
}: {
  campaign: OutreachCampaign;
  progress: CampaignProgress;
  selected: boolean;
  onSelect: () => void;
  onEdit?: () => void;
}) {
  const percent = Math.min(
    100,
    Math.floor((progress.reached / campaign.targetCount) * 100),
  );
  const completed = progress.reached >= campaign.targetCount;

  return (
    <article
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm",
        selected ? "border-[var(--accent-color)]" : "border-border/60",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="break-words font-bold tracking-tight text-foreground">
            {campaign.name}
          </h3>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {campaign.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
                {campaign.location}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
              {formatOutreachDate(campaign.startsOn)}
              {campaign.endsOn
                ? ` – ${formatOutreachDate(campaign.endsOn)}`
                : ""}
            </span>
          </div>
        </div>
        {onEdit ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 rounded-lg text-muted-foreground"
            aria-label={`Edit ${campaign.name}`}
            onClick={onEdit}
          >
            <Pencil />
          </Button>
        ) : null}
      </div>

      <div className="mt-auto space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="text-2xl font-bold tabular-nums text-foreground">
              {progress.reached.toLocaleString()}
            </span>{" "}
            of {campaign.targetCount.toLocaleString()} people
          </p>
          <span className="text-xs font-semibold tabular-nums text-muted-foreground">
            {percent}%
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`${campaign.name} progress`}
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn(
              "h-full rounded-full",
              completed ? "bg-emerald-500" : "bg-[var(--accent-color)]",
            )}
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="flex min-h-9 flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {progress.withoutDetails > 0
              ? `+${progress.withoutDetails} without contact details`
              : ""}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-lg text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
            aria-pressed={selected}
            aria-label={`Show contacts from ${campaign.name}`}
            onClick={onSelect}
          >
            {selected ? "Show all" : "Show contacts"}
          </Button>
        </div>
      </div>
    </article>
  );
}
