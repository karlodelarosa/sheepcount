import type {
  EvangelismStage,
  MembershipType,
  Person,
  UpdatePersonInput,
} from "@/lib/people";

export type MembershipFacts = {
  has201File: boolean;
  isWorkingInChurch: boolean;
};

export function getMembershipFacts(
  person: Pick<Person, "membershipType" | "has201File" | "isWorkingInChurch">,
): MembershipFacts {
  return {
    has201File: person.has201File ?? isMemberType(person.membershipType),
    isWorkingInChurch:
      person.isWorkingInChurch ??
      ["Worker", "Volunteer Worker"].includes(person.membershipType),
  };
}

export function classificationForMembershipFacts(
  facts: MembershipFacts,
): MembershipType {
  if (facts.has201File) return facts.isWorkingInChurch ? "Worker" : "Member";
  return facts.isWorkingInChurch ? "Volunteer Worker" : "Attender";
}

export function membershipUpdateForPerson(
  person: Pick<
    Person,
    "membershipType" | "evangelismStage" | "has201File" | "isWorkingInChurch"
  >,
  input: UpdatePersonInput,
): UpdatePersonInput {
  if (
    input.has201File === undefined &&
    input.isWorkingInChurch === undefined &&
    input.membershipType === undefined
  )
    return { ...input };
  const current = getMembershipFacts(person);
  const base =
    input.membershipType === undefined
      ? current
      : getMembershipFacts({ membershipType: input.membershipType });
  const facts = {
    has201File: input.has201File ?? base.has201File,
    isWorkingInChurch: input.isWorkingInChurch ?? base.isWorkingInChurch,
  };
  const outreachType = input.membershipType ?? person.membershipType;
  const membershipType =
    !facts.has201File &&
    !facts.isWorkingInChurch &&
    (outreachType === "Prospect" || outreachType === "For Evangelism")
      ? outreachType
      : classificationForMembershipFacts(facts);
  let evangelismStage = input.evangelismStage ?? person.evangelismStage;
  if (membershipType === "Worker") evangelismStage = "Worker";
  else if (evangelismStage === "Worker")
    evangelismStage =
      facts.has201File || facts.isWorkingInChurch
        ? "Discipleship"
        : "Follow-up";
  else if (facts.has201File && !current.has201File)
    evangelismStage = "Discipleship";
  return {
    ...input,
    ...facts,
    membershipType,
    evangelismStage,
    isProspect: membershipType === "Prospect",
  };
}

/** Legacy classification values retained for storage compatibility. */
export const MEMBERSHIP_PATH = [
  "Attender",
  "Member",
  "Volunteer Worker",
  "Worker",
] as const;

export type MembershipPathType = (typeof MEMBERSHIP_PATH)[number];

export const MEMBERSHIP_PATH_LABELS: Record<MembershipPathType, string> = {
  Attender: "Attender",
  Member: "Member",
  "Volunteer Worker": "Volunteer",
  Worker: "Worker",
};

export const MEMBERSHIP_PATH_DESCRIPTIONS: Record<MembershipPathType, string> =
  {
    Attender: "Regular attendee, not yet a member",
    Member: "201 file confirmed; not working in church",
    "Volunteer Worker": "Working in church without a 201 file",
    Worker: "201 file confirmed and working in church",
  };

export function isMembershipPathType(
  type: MembershipType,
): type is MembershipPathType {
  return (MEMBERSHIP_PATH as readonly string[]).includes(type);
}

/** A confirmed 201 file makes someone a member, whether or not they work. */
export function isMemberType(type: MembershipType): boolean {
  return type === "Member" || type === "Worker";
}

export function evangelismStageForMembershipType(
  type: MembershipPathType,
): EvangelismStage {
  switch (type) {
    case "Attender":
      return "Follow-up";
    case "Member":
      return "Discipleship";
    case "Volunteer Worker":
      return "Follow-up";
    case "Worker":
      return "Worker";
  }
}

export const MEMBERSHIP_TYPE_OPTIONS: {
  value: MembershipType;
  label: string;
}[] = [
  { value: "Prospect", label: "Prospect" },
  { value: "For Evangelism", label: "For Evangelism" },
  { value: "Attender", label: "Attender" },
  { value: "Member", label: "Member" },
  { value: "Volunteer Worker", label: "Volunteer" },
  { value: "Worker", label: "Worker" },
];

export function defaultsForMembershipType(type: MembershipType): {
  isProspect: boolean;
  evangelismStage: EvangelismStage;
} {
  if (type === "Prospect") {
    return { isProspect: true, evangelismStage: "First-time Attendee" };
  }
  if (type === "For Evangelism") {
    return { isProspect: false, evangelismStage: "First-time Attendee" };
  }
  if (isMembershipPathType(type)) {
    return {
      isProspect: false,
      evangelismStage: evangelismStageForMembershipType(type),
    };
  }
  return { isProspect: false, evangelismStage: "Follow-up" };
}

export function getMembershipColor(type: string): string {
  switch (type) {
    case "Worker":
      return "bg-purple-100 text-purple-700 dark:bg-purple-800 dark:text-purple-300";
    case "Volunteer Worker":
      return "bg-violet-100 text-violet-700 dark:bg-violet-800 dark:text-violet-300";
    case "Member":
      return "bg-blue-100 text-blue-700 dark:bg-blue-800 dark:text-blue-300";
    case "Attender":
      return "bg-green-100 text-green-700 dark:bg-emerald-800 dark:text-emerald-300";
    case "New Comer":
      return "bg-teal-100 text-teal-700 dark:bg-teal-800 dark:text-teal-300";
    case "Prospect":
      return "bg-amber-100 text-amber-700 dark:bg-amber-800 dark:text-amber-300";
    case "For Evangelism":
      return "bg-orange-100 text-orange-700 dark:bg-orange-800 dark:text-orange-300";
    default:
      return "bg-slate-100 text-slate-700 dark:bg-zinc-700 dark:text-zinc-300";
  }
}

const NEWCOMER_PERIOD_DAYS = 30;

/** First visit date — prefers recorded first attendance over directory join date. */
export function getPersonVisitDate(person: {
  firstAttendance?: string;
  joinDate?: string;
}): string {
  return person.firstAttendance || person.joinDate || "";
}

/** Attenders within their first calendar month are shown as "New Comer". */
export function isAttenderNewComer(visitDate: string): boolean {
  if (!visitDate) return false;
  const joined = new Date(visitDate);
  if (Number.isNaN(joined.getTime())) return false;

  const today = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const daysSinceJoin = Math.floor(
    (today.getTime() - joined.getTime()) / msPerDay,
  );
  return daysSinceJoin >= 0 && daysSinceJoin < NEWCOMER_PERIOD_DAYS;
}

export function getMembershipDisplayLabel(
  membershipType: string,
  joinDate?: string,
): string {
  if (
    membershipType === "Attender" &&
    joinDate &&
    isAttenderNewComer(joinDate)
  ) {
    return "New Comer";
  }
  if (membershipType === "Volunteer Worker") return "Volunteer";
  return membershipType;
}

export function getMembershipDisplayColor(
  membershipType: string,
  joinDate?: string,
): string {
  const label = getMembershipDisplayLabel(membershipType, joinDate);
  return getMembershipColor(label);
}
