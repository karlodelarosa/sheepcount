import type { Person } from "@/lib/people";

/**
 * Everything a status change can overwrite, so Undo restores it exactly.
 * An empty memberSince clears a date that the change filled in.
 */
export function getStatusSnapshot(
  person: Pick<Person, "membershipType" | "evangelismStage" | "memberSince">,
) {
  return {
    membershipType: person.membershipType,
    evangelismStage: person.evangelismStage,
    memberSince: person.memberSince,
  };
}
