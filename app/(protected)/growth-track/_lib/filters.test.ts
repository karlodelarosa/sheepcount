import { describe, expect, it } from "vitest";
import type { GrowthTrackPerson } from "@/lib/growth-track/types";
import { getNextStepAction } from "./filters";

describe("journey membership review", () => {
  it.each(["Attender", "Volunteer Worker", "Member"] as const)(
    "reviews the recorded facts instead of directly promoting %s to Worker",
    membershipType => {
      const person: GrowthTrackPerson = {
        id: "person-1",
        name: "Jamie Rivera",
        membershipType,
        evangelismStage: "Discipleship",
        lastActive: "2027-01-01",
        assignmentStatus: "assigned",
        followUpMessageSent: true,
        outreachPriority: null,
      };
      expect(getNextStepAction(person).action).toBe("review_membership");
    },
  );
});
