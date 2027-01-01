import { describe, expect, it } from "vitest";
import {
  challengeDates,
  createOrganizationChallenge,
  updateOrganizationChallenge,
  challengeStatus,
  challengeToInput,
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

const existing = {
  id: "challenge-a",
  week: 3,
  title: "Into the Word",
  mission: "Read John 4",
  details: ["Read the chapter", "Share a reflection"],
  icebreaker: "What stood out?",
  starts_at: "2027-01-03T16:00:00.000Z",
  ends_at: "2027-01-10T16:00:00.000Z",
  requires_photo: true,
  badge_key: "word" as const,
  badge_title: "Into the Word",
  published: true,
};
it("prefills every editable field using the Manila calendar date", () => {
  expect(challengeToInput(existing)).toEqual({
    title: existing.title,
    mission: existing.mission,
    details: "Read the chapter\nShare a reflection",
    icebreaker: existing.icebreaker,
    startDate: "2027-01-04",
    requiresPhoto: true,
    badgeKey: "word",
    badgeTitle: existing.badge_title,
  });
});
it("updates the existing organization challenge and propagates save failures", async () => {
  const calls: unknown[] = [];
  const client = {
    rpc: async (...args: unknown[]) => {
      calls.push(args);
      return { data: null, error: { message: "Save failed" } };
    },
  };
  await expect(
    updateOrganizationChallenge(client as never, "org-a", existing.id, {
      ...challengeToInput(existing),
      title: " Updated title ",
    }),
  ).rejects.toEqual({ message: "Save failed" });
  expect(calls).toEqual([
    [
      "update_circle_weekly_challenge",
      {
        p_organization_id: "org-a",
        p_challenge_id: existing.id,
        p_challenge: {
          title: "Updated title",
          mission: existing.mission,
          details: existing.details,
          icebreaker: existing.icebreaker,
          starts_at: existing.starts_at,
          ends_at: existing.ends_at,
          requires_photo: true,
          badge_key: "word",
          badge_title: existing.badge_title,
        },
      },
    ],
  ]);
});
it("distinguishes disabled, scheduled and published challenges", () => {
  const now = Date.parse("2027-01-01T00:00:00Z");
  expect(challengeStatus(existing, false, now)).toBe("Disabled");
  expect(challengeStatus({ ...existing, published: false }, true, now)).toBe(
    "Disabled",
  );
  expect(challengeStatus(existing, true, now)).toBe("Scheduled");
  expect(challengeStatus(existing, true, Date.parse(existing.starts_at))).toBe(
    "Published",
  );
  expect(challengeStatus(existing, true, Date.parse(existing.ends_at))).toBe(
    "Published",
  );
});
