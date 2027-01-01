import { describe, expect, it } from "vitest";
import type { Person } from "@/lib/people";
import { buildGrowthTrackPeople, isGrowthTrackCandidate } from "./build-people";

const attender = {
  id: "person-1",
  name: "Jamie Rivera",
  status: "Active",
  membershipType: "Attender",
  evangelismStage: "First-time Attendee",
} as Person;

describe("visitor journey exclusion", () => {
  it("excludes a visitor even when their stage normally requires follow-up", () => {
    expect(isGrowthTrackCandidate({ ...attender, isVisitor: true })).toBe(
      false,
    );
  });

  it("keeps existing people eligible and restores eligibility when untagged", () => {
    expect(isGrowthTrackCandidate(attender)).toBe(true);
    expect(isGrowthTrackCandidate({ ...attender, isVisitor: false })).toBe(
      true,
    );
    expect(isGrowthTrackCandidate({ ...attender, status: "Inactive" })).toBe(
      false,
    );
  });

  it("omits visitors from the pipeline and outreach actions", () => {
    const result = buildGrowthTrackPeople({
      people: [attender, { ...attender, id: "visitor", isVisitor: true }],
      activities: [],
      cellGroupMembers: [],
      cellGroups: [],
      lifeGroupMembers: [],
      discipleshipEnrollments: [],
      getPersonCellGroup: () => undefined,
    });
    expect(result.map(person => person.id)).toEqual(["person-1"]);
    expect(result[0].outreachPriority).toBe("contact");
  });
});

it("keeps volunteers outside the Worker stage and derives workers from both facts", () => {
  const result = buildGrowthTrackPeople({
    people: [
      {
        ...attender,
        id: "volunteer",
        membershipType: "Volunteer Worker",
        evangelismStage: "Worker",
        has201File: false,
        isWorkingInChurch: true,
      },
      {
        ...attender,
        id: "worker",
        membershipType: "Worker",
        has201File: true,
        isWorkingInChurch: true,
      },
    ],
    activities: [],
    cellGroupMembers: [],
    cellGroups: [],
    lifeGroupMembers: [],
    discipleshipEnrollments: [],
    getPersonCellGroup: () => undefined,
  });
  expect(result.find(p => p.id === "volunteer")?.evangelismStage).toBe(
    "Discipleship",
  );
  expect(result.find(p => p.id === "worker")?.evangelismStage).toBe("Worker");
});
