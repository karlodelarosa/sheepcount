import { describe, expect, it } from "vitest";
import { isConfiguredMinistryAssignment } from "./work-ministry-assignment";

const teams = [{ id: "team-a", ministryId: "ministry-a" }];
const roles = [{ teamId: "team-a", name: "Musician" }];

describe("configured ministry assignments", () => {
  it("accepts a configured role in the selected ministry's team", () => {
    expect(
      isConfiguredMinistryAssignment(
        "ministry-a",
        "team-a",
        "Musician",
        teams,
        roles,
      ),
    ).toBe(true);
  });
  it("rejects a team from another ministry", () => {
    expect(
      isConfiguredMinistryAssignment(
        "ministry-b",
        "team-a",
        "Musician",
        teams,
        roles,
      ),
    ).toBe(false);
  });
  it("rejects free-text roles, missing teams, and roles from another team", () => {
    expect(
      isConfiguredMinistryAssignment(
        "ministry-a",
        "team-a",
        "Singer",
        teams,
        roles,
      ),
    ).toBe(false);
    expect(
      isConfiguredMinistryAssignment(
        "ministry-a",
        "",
        "Musician",
        teams,
        roles,
      ),
    ).toBe(false);
    expect(
      isConfiguredMinistryAssignment(
        "ministry-a",
        "team-a",
        "Musician",
        teams,
        [{ teamId: "team-b", name: "Musician" }],
      ),
    ).toBe(false);
  });
});
