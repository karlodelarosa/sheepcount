import { describe, expect, it } from "vitest";
import { getAdminPositionOptions } from "./admin-position-options";

describe("administrative position choices", () => {
  it("keeps only the three fixed positions when there are no ministries", () => {
    expect(getAdminPositionOptions([])).toEqual([
      "Head Pastor",
      "Secretary",
      "Treasurer",
    ]);
  });

  it("appends configured ministries in their display order without changing the source", () => {
    const ministries = [
      { name: "Outreach", sortOrder: 2 },
      { name: "Worship", sortOrder: 1 },
    ];

    expect(getAdminPositionOptions(ministries)).toEqual([
      "Head Pastor",
      "Secretary",
      "Treasurer",
      "Worship",
      "Outreach",
    ]);
    expect(ministries[0].name).toBe("Outreach");
  });

  it("omits blank names and avoids duplicate choices including the fixed positions", () => {
    expect(
      getAdminPositionOptions([
        { name: " secretary ", sortOrder: 0 },
        { name: " Worship ", sortOrder: 1 },
        { name: "worship", sortOrder: 2 },
        { name: "  ", sortOrder: 3 },
      ]),
    ).toEqual(["Head Pastor", "Secretary", "Treasurer", "Worship"]);
  });

  it("uses the latest ministry names after additions, renames, and removals", () => {
    expect(
      getAdminPositionOptions([{ name: "Music", sortOrder: 0 }]),
    ).toContain("Music");
    const updatedOptions = getAdminPositionOptions([
      { name: "Worship", sortOrder: 0 },
      { name: "Outreach", sortOrder: 1 },
    ]);
    expect(updatedOptions).toContain("Worship");
    expect(updatedOptions).toContain("Outreach");
    expect(updatedOptions).not.toContain("Music");
    expect(getAdminPositionOptions([])).not.toContain("Outreach");
  });
});
