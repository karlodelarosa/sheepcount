"use client";

import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  classificationForMembershipFacts,
  getMembershipDisplayLabel,
  type MembershipFacts,
} from "@/lib/membership-path";

type Props = {
  value: MembershipFacts;
  onChange: (value: MembershipFacts) => void;
  disabled?: boolean;
  idPrefix?: string;
};

export function MembershipFactsFields({
  value,
  onChange,
  disabled = false,
  idPrefix = "membership",
}: Props) {
  return (
    <fieldset
      disabled={disabled}
      className="space-y-3 rounded-xl border border-border/70 p-4"
    >
      <legend className="px-1 text-sm font-medium">
        Membership & church work
      </legend>
      <div>
        <div className="flex items-center gap-3">
          <input
            id={`${idPrefix}-201`}
            name="has201File"
            type="checkbox"
            checked={value.has201File}
            onChange={event =>
              onChange({ ...value, has201File: event.target.checked })
            }
            aria-describedby={`${idPrefix}-201-help`}
            className="size-4 rounded accent-[var(--accent-color)]"
          />
          <Label htmlFor={`${idPrefix}-201`}>Has 201 file</Label>
        </div>
        <p
          id={`${idPrefix}-201-help`}
          className="mt-1.5 text-xs text-muted-foreground"
        >
          Confirm manually after 16 Fundamentals and baptism. The 201 file is
          kept outside the app.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <input
          id={`${idPrefix}-work`}
          name="isWorkingInChurch"
          type="checkbox"
          checked={value.isWorkingInChurch}
          onChange={event =>
            onChange({ ...value, isWorkingInChurch: event.target.checked })
          }
          className="size-4 rounded accent-[var(--accent-color)]"
        />
        <Label htmlFor={`${idPrefix}-work`}>Working in church</Label>
      </div>
      <p className="text-sm" aria-live="polite">
        Classification:{" "}
        <Badge variant="secondary">
          {getMembershipDisplayLabel(classificationForMembershipFacts(value))}
        </Badge>
      </p>
    </fieldset>
  );
}
