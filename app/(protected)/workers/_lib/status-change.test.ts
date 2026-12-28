import { describe, expect, it } from "vitest";
import { getStatusSnapshot } from "./status-change";

describe("undoing a status change", () => {
  it("restores the original status, stage and member date", () => {
    expect(
      getStatusSnapshot({
        membershipType: "Worker",
        evangelismStage: "Discipleship",
        memberSince: "2024-01-07",
      }),
    ).toEqual({
      membershipType: "Worker",
      evangelismStage: "Discipleship",
      memberSince: "2024-01-07",
    });
  });
  it("clears a member date that did not exist before", () => {
    expect(
      getStatusSnapshot({
        membershipType: "Attender",
        evangelismStage: "Follow-up",
        memberSince: "",
      }).memberSince,
    ).toBe("");
  });
});
