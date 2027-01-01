import { describe, expect, it } from "vitest";
import {
  getMembershipFacts,
  classificationForMembershipFacts,
  membershipUpdateForPerson,
  isMemberType,
  defaultsForMembershipType,
} from "./membership-path";
import type { Person } from "./people";

const person = (membershipType: Person["membershipType"], extra = {}) =>
  ({ membershipType, evangelismStage: "Discipleship", ...extra }) as Person;

describe("201 file and church work", () => {
  it.each([
    [false, false, "Attender"],
    [false, true, "Volunteer Worker"],
    [true, false, "Member"],
    [true, true, "Worker"],
  ] as const)("derives %s/%s as %s", (has201File, isWorkingInChurch, type) => {
    expect(
      classificationForMembershipFacts({ has201File, isWorkingInChurch }),
    ).toBe(type);
  });

  it("counts workers as members, and volunteers as non-members", () => {
    expect(isMemberType("Member")).toBe(true);
    expect(isMemberType("Worker")).toBe(true);
    expect(isMemberType("Volunteer Worker")).toBe(false);
    expect(
      defaultsForMembershipType("Volunteer Worker").evangelismStage,
    ).not.toBe("Worker");
  });

  it("infers legacy facts without treating a volunteer as a member", () => {
    expect(getMembershipFacts(person("Volunteer Worker"))).toEqual({
      has201File: false,
      isWorkingInChurch: true,
    });
    expect(getMembershipFacts(person("Worker"))).toEqual({
      has201File: true,
      isWorkingInChurch: true,
    });
  });

  it("adding a 201 file to a volunteer keeps their church work and makes a worker", () => {
    expect(
      membershipUpdateForPerson(person("Volunteer Worker"), {
        has201File: true,
      }),
    ).toMatchObject({
      has201File: true,
      isWorkingInChurch: true,
      membershipType: "Worker",
      evangelismStage: "Worker",
    });
  });

  it("stopping church work keeps the 201 file and leaves the Worker stage", () => {
    expect(
      membershipUpdateForPerson(
        person("Worker", { evangelismStage: "Worker" }),
        { isWorkingInChurch: false },
      ),
    ).toMatchObject({
      has201File: true,
      isWorkingInChurch: false,
      membershipType: "Member",
      evangelismStage: "Discipleship",
    });
  });

  it("removing a 201 file keeps church work but leaves the Worker stage", () => {
    expect(
      membershipUpdateForPerson(
        person("Worker", { evangelismStage: "Worker" }),
        { has201File: false },
      ),
    ).toMatchObject({
      has201File: false,
      isWorkingInChurch: true,
      membershipType: "Volunteer Worker",
      evangelismStage: "Discipleship",
    });
  });

  it("preserves outreach classifications and stage on unrelated profile edits", () => {
    expect(
      membershipUpdateForPerson(person("Prospect"), { phone: "123" }),
    ).toEqual({ phone: "123" });
    expect(
      membershipUpdateForPerson(person("For Evangelism"), {
        has201File: false,
        isWorkingInChurch: false,
      }).membershipType,
    ).toBe("For Evangelism");
  });
});
