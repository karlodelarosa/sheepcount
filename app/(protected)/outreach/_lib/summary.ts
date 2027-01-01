import type {
  OutreachContact,
  OutreachData,
  OutreachEncounter,
} from "@/lib/supabase/outreach";

export type OutreachView = "all" | "follow_up" | "no_details" | "in_people";

export type OutreachFilters = {
  search: string;
  view: OutreachView;
  campaignId: string;
};

export type CampaignProgress = {
  /** Different people with a way to tell them apart. Counts toward the target. */
  reached: number;
  /** Name-only contacts, which could be someone already counted. */
  withoutDetails: number;
};

/** A name alone cannot prove that two entries are different people. */
export function isIdentified(contact: OutreachContact): boolean {
  return Boolean(
    contact.personId || contact.phone || contact.email || contact.socialContact,
  );
}

export function groupEncounters(
  encounters: OutreachEncounter[],
): Map<string, OutreachEncounter[]> {
  const byContact = new Map<string, OutreachEncounter[]>();
  for (const encounter of encounters) {
    const list = byContact.get(encounter.contactId);
    if (list) list.push(encounter);
    else byContact.set(encounter.contactId, [encounter]);
  }
  for (const list of byContact.values()) {
    list.sort((a, b) => b.metOn.localeCompare(a.metOn));
  }
  return byContact;
}

export function buildCampaignProgress({
  campaigns,
  contacts,
  encounters,
}: OutreachData): Map<string, CampaignProgress> {
  const contactById = new Map(contacts.map(c => [c.id, c]));
  return new Map(
    campaigns.map(campaign => {
      const met = new Set(
        encounters
          .filter(e => e.campaignId === campaign.id)
          .map(e => e.contactId),
      );
      const progress = { reached: 0, withoutDetails: 0 };
      for (const id of met) {
        const contact = contactById.get(id);
        if (!contact) continue;
        if (isIdentified(contact)) progress.reached++;
        else progress.withoutDetails++;
      }
      return [campaign.id, progress];
    }),
  );
}

export function matchesView(
  contact: OutreachContact,
  view: OutreachView,
): boolean {
  switch (view) {
    case "follow_up":
      return contact.wantsFollowUp && !contact.personId;
    case "no_details":
      return !isIdentified(contact);
    case "in_people":
      return contact.personId !== null;
    default:
      return true;
  }
}

export function filterContacts(
  contacts: OutreachContact[],
  encountersByContact: Map<string, OutreachEncounter[]>,
  filters: OutreachFilters,
): OutreachContact[] {
  const query = filters.search.trim().toLowerCase();
  const queryDigits = query.replace(/\D/g, "");
  return contacts.filter(contact => {
    if (!matchesView(contact, filters.view)) return false;
    if (
      filters.campaignId !== "all" &&
      !encountersByContact
        .get(contact.id)
        ?.some(e => e.campaignId === filters.campaignId)
    ) {
      return false;
    }
    if (!query) return true;
    return (
      [
        contact.name,
        contact.phone,
        contact.email,
        contact.socialContact,
        contact.place,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query) ||
      (queryDigits.length >= 4 &&
        contact.phone.replace(/\D/g, "").includes(queryDigits))
    );
  });
}

/** Today in the user's time zone, as YYYY-MM-DD. */
export function todayIso(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatOutreachDate(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
