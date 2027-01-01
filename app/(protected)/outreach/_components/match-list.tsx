import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type {
  OutreachMatch,
  OutreachMatchReason,
} from "@/lib/supabase/outreach";

const REASON_LABELS: Record<OutreachMatchReason, string> = {
  phone: "Same phone",
  email: "Same email",
  social: "Same social media",
  name: "Same name",
};

export function MatchList({
  matches,
  disabled,
  onSelect,
}: {
  matches: OutreachMatch[];
  disabled: boolean;
  onSelect: (match: OutreachMatch) => void;
}) {
  return (
    <ul className="max-h-72 space-y-2 overflow-y-auto">
      {matches.map(match => (
        <li
          key={match.contactId ?? match.personId}
          className="flex flex-col gap-3 rounded-xl border border-border/80 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-1.5">
            <p className="break-words text-sm font-semibold text-foreground">
              {match.name}
            </p>
            <p className="break-words text-xs text-muted-foreground">
              {[
                match.personId ? "In People" : "Outreach contact",
                match.phone,
                match.place,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {match.reasons.map(reason => (
                <Badge
                  key={reason}
                  className="rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                >
                  {REASON_LABELS[reason]}
                </Badge>
              ))}
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            className="shrink-0 rounded-xl"
            disabled={disabled}
            aria-label={`Same person as ${match.name}`}
            onClick={() => onSelect(match)}
          >
            Same person
          </Button>
        </li>
      ))}
    </ul>
  );
}
