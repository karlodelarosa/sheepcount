import { describe, expect, it } from "vitest";
import type {
  OutreachContact,
  OutreachEncounter,
} from "@/lib/supabase/outreach";
import {
  buildCampaignProgress,
  filterContacts,
  groupEncounters,
  todayIso,
} from "./summary";

const contact = (
  id: string,
  overrides: Partial<OutreachContact> = {},
): OutreachContact => ({
  id,
  personId: null,
  firstName: id,
  lastName: "",
  name: id,
  phone: "",
  email: "",
  socialContact: "",
  place: "",
  wantsFollowUp: false,
  ...overrides,
});

const met = (
  id: string,
  contactId: string,
  campaignId: string | null,
  metOn = "2027-01-02",
): OutreachEncounter => ({
  id,
  contactId,
  campaignId,
  metByPersonId: null,
  metOn,
  notes: "",
});

const contacts = [
  contact("juan", { phone: "0917 123 4567", wantsFollowUp: true }),
  contact("ana"),
  contact("maria", { personId: "p1", wantsFollowUp: true }),
];
const encounters = [
  met("1", "juan", "campus", "2027-01-01"),
  met("2", "juan", "campus", "2027-01-08"),
  met("3", "ana", "campus"),
  met("4", "maria", null),
];
const byContact = groupEncounters(encounters);
const ids = (filters: Partial<Parameters<typeof filterContacts>[2]>) =>
  filterContacts(contacts, byContact, {
    search: "",
    view: "all",
    campaignId: "all",
    ...filters,
  }).map(c => c.id);

describe("outreach summary", () => {
  it("counts a person met twice once, and name-only contacts separately", () => {
    const progress = buildCampaignProgress({
      campaigns: [
        {
          id: "campus",
          name: "Campus",
          location: "",
          targetCount: 10,
          startsOn: "2027-01-01",
          endsOn: "",
        },
      ],
      contacts,
      encounters,
    });
    expect(progress.get("campus")).toEqual({ reached: 1, withoutDetails: 1 });
  });

  it("lists the latest meeting first", () => {
    expect(byContact.get("juan")?.map(e => e.id)).toEqual(["2", "1"]);
  });

  it("filters by view and campaign", () => {
    expect(ids({ view: "follow_up" })).toEqual(["juan"]);
    expect(ids({ view: "no_details" })).toEqual(["ana"]);
    expect(ids({ view: "in_people" })).toEqual(["maria"]);
    expect(ids({ campaignId: "campus" })).toEqual(["juan", "ana"]);
  });

  it("finds a phone number however it is spaced", () => {
    expect(ids({ search: "0917-123" })).toEqual(["juan"]);
  });

  it("uses the local calendar date", () => {
    expect(todayIso(new Date(2027, 0, 2, 0, 30))).toBe("2027-01-02");
  });
});
