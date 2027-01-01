import { describe, expect, it } from "vitest";
import {
  rewardTargets,
  rewardPayload,
  saveOrganizationReward,
  loadManagedRewards,
} from "./circles-rewards";

const levels = [1, 2, 3, 4, 5, 6];
describe("Circles reward rules", () => {
  it("previews intervals from the starting level and only uses configured levels", () => {
    expect(rewardTargets({ kind: "interval", value: 2 }, 1, levels)).toEqual([
      3, 5,
    ]);
    expect(rewardTargets({ kind: "interval", value: 2 }, 3, levels)).toEqual([
      5,
    ]);
    expect(rewardTargets({ kind: "milestone", value: 5 }, 3, levels)).toEqual([
      5,
    ]);
    expect(rewardTargets({ kind: "milestone", value: 2 }, 3, levels)).toEqual(
      [],
    );
  });
  it.each([0, -1, 1.5, NaN, Infinity])(
    "rejects invalid intervals %s",
    value => {
      expect(() =>
        rewardPayload({
          title: "Break",
          description: "",
          kind: "interval",
          value,
          active: true,
        }),
      ).toThrow();
    },
  );
  it("trims reward text and validates blank names", () => {
    expect(
      rewardPayload({
        title: " New book ",
        description: " Enjoy it ",
        kind: "milestone",
        value: 5,
        active: true,
      }),
    ).toMatchObject({ title: "New book", description: "Enjoy it", value: 5 });
    expect(() =>
      rewardPayload({
        title: " ",
        description: "",
        kind: "milestone",
        value: 3,
        active: true,
      }),
    ).toThrow("Name");
  });
  it("scopes organization saves and propagates database errors", async () => {
    const calls: unknown[] = [];
    const client = {
      rpc: async (...args: unknown[]) => {
        calls.push(args);
        return {
          data: null,
          error: { message: "Administrator access required" },
        };
      },
    };
    const input = {
      title: "Book",
      description: "",
      kind: "milestone" as const,
      value: 5,
      active: true,
    };
    await expect(
      saveOrganizationReward(client as never, "org", input, "rule"),
    ).rejects.toEqual({ message: "Administrator access required" });
    expect(calls).toEqual([
      [
        "save_circle_reward_rule",
        {
          p_organization_id: "org",
          p_rule_id: "rule",
          p_personal: false,
          p_reward: input,
        },
      ],
    ]);
    await expect(loadManagedRewards(client as never, "org")).rejects.toEqual({
      message: "Administrator access required",
    });
  });
});
