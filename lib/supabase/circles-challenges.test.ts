import { describe, expect, it } from "vitest";
import {
  challengeDates,
  createOrganizationChallenge,
} from "./circles-challenges";

describe("organization challenges", () => {
  it("uses Monday midnight in Manila and an exclusive seven-day end", () => {
    expect(challengeDates("2027-02-01")).toEqual({
      starts_at: "2027-01-31T16:00:00.000Z",
      ends_at: "2027-02-07T16:00:00.000Z",
    });
  });
  it.each(["", "invalid", "2027-02-02", "2027-02-30"])(
    "rejects invalid schedule %s",
    date => {
      expect(() => challengeDates(date)).toThrow("Choose a Monday");
    },
  );
  it("creates through the shared database RPC and propagates errors", async () => {
    const calls: unknown[] = [];
    const client = {
      rpc: async (...args: unknown[]) => {
        calls.push(args);
        return {
          data: null,
          error: { message: "That week already has a challenge" },
        };
      },
    };
    await expect(
      createOrganizationChallenge(client as never, "org-a", {
        title: " Serve together ",
        mission: " Help a neighbor ",
        details: " First step\n\n Second step ",
        icebreaker: " What did you learn? ",
        startDate: "2027-02-01",
        requiresPhoto: true,
        badgeKey: "gratitude",
        badgeTitle: " Kind heart ",
      }),
    ).rejects.toEqual({ message: "That week already has a challenge" });
    expect(calls).toEqual([
      [
        "create_circle_weekly_challenge",
        {
          p_organization_id: "org-a",
          p_challenge: {
            title: "Serve together",
            mission: "Help a neighbor",
            details: ["First step", "Second step"],
            icebreaker: "What did you learn?",
            starts_at: "2027-01-31T16:00:00.000Z",
            ends_at: "2027-02-07T16:00:00.000Z",
            requires_photo: true,
            badge_key: "gratitude",
            badge_title: "Kind heart",
          },
        },
      ],
    ]);
  });
});
