"use client";

import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  getMembershipDisplayColor,
  getMembershipDisplayLabel,
  getPersonVisitDate,
  MEMBERSHIP_PATH,
  MEMBERSHIP_PATH_LABELS,
  type MembershipPathType,
} from "@/lib/membership-path";
import { usePeople, type Person } from "@/lib/people";
import { cn } from "@/lib/utils";
import { getStatusSnapshot } from "../_lib/status-change";

/** Changes a person's status in place. Ministry assignments are not touched. */
export function PersonStatusSelect({ person }: { person: Person }) {
  const { updatePerson, isSaving } = usePeople();
  const visitDate = getPersonVisitDate(person);

  async function change(next: MembershipPathType) {
    if (next === person.membershipType) return;
    const previous = getStatusSnapshot(person);
    const updated = await updatePerson(
      person.id,
      { membershipType: next },
      { quiet: true },
    );
    if (!updated) return;
    // The row moves to another tab, so offer the way back here.
    toast.success(`${person.name} moved to ${MEMBERSHIP_PATH_LABELS[next]}`, {
      action: {
        label: "Undo",
        onClick: () => void updatePerson(person.id, previous),
      },
    });
  }

  return (
    <Select
      value={person.membershipType}
      onValueChange={value => void change(value as MembershipPathType)}
      disabled={isSaving}
    >
      <SelectTrigger
        size="sm"
        aria-label={`Change status for ${person.name}`}
        className={cn(
          "w-32 rounded-lg border-0 text-xs font-medium",
          getMembershipDisplayColor(person.membershipType, visitDate),
        )}
      >
        {getMembershipDisplayLabel(person.membershipType, visitDate)}
      </SelectTrigger>
      <SelectContent>
        {MEMBERSHIP_PATH.map(type => (
          <SelectItem key={type} value={type}>
            {MEMBERSHIP_PATH_LABELS[type]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
