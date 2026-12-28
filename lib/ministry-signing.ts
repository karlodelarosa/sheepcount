import type { WorkMinistryMember } from "@/lib/supabase/work-ministries";

export type MinistrySigning = Pick<
  WorkMinistryMember,
  "memberUntil" | "signedOn" | "notRenewed"
>;

export type MinistrySigningStatus =
  | "signed"
  | "pending"
  | "not_renewed"
  | "unrecorded";

export const MINISTRY_SIGNING_LABELS: Record<MinistrySigningStatus, string> = {
  signed: "Signed",
  pending: "Pending renewal",
  not_renewed: "Not renewed",
  unrecorded: "No signing recorded",
};

export const MINISTRY_SIGNING_COLORS: Record<MinistrySigningStatus, string> = {
  signed:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
  not_renewed: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
  unrecorded: "bg-slate-100 text-slate-700 dark:bg-zinc-700 dark:text-zinc-200",
};

/** Calendar date where the operator is, so membership lasts all of December 31. */
export function toDateString(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Signing expires on its own: the status is always worked out from the date. */
export function getMinistrySigningStatus(
  signing: MinistrySigning,
  today = new Date(),
): MinistrySigningStatus {
  if (signing.memberUntil && signing.memberUntil >= toDateString(today))
    return "signed";
  if (signing.notRenewed) return "not_renewed";
  return signing.memberUntil ? "pending" : "unrecorded";
}

export function isSignedMinistryMember(
  signing: MinistrySigning,
  today = new Date(),
): boolean {
  return getMinistrySigningStatus(signing, today) === "signed";
}

/**
 * Year-end dates someone can sign until. In December next year comes first,
 * because signing for the current year would expire within days.
 */
export function getSigningOptions(today = new Date()): string[] {
  const year = today.getFullYear();
  const current = `${year}-12-31`;
  return today.getMonth() === 11 ? [`${year + 1}-12-31`, current] : [current];
}

export function createSigning(
  memberUntil: string,
  today = new Date(),
): MinistrySigning {
  return { memberUntil, signedOn: toDateString(today), notRenewed: false };
}

export function countSigned(
  members: readonly MinistrySigning[],
  today = new Date(),
) {
  const signed = members.filter(member =>
    isSignedMinistryMember(member, today),
  ).length;
  return { signed, volunteers: members.length - signed };
}

/** "2027-12-31" as "Dec 31, 2027", without shifting across time zones. */
export function formatSigningDate(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
