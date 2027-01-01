import type { SupabaseClient } from "@supabase/supabase-js";

export type RewardInput = {
  title: string;
  description: string;
  kind: "interval" | "milestone";
  value: number;
  active: boolean;
};
export type RewardRule = RewardInput & {
  id: string;
  start_level: number;
  highest_level?: number;
  personal: boolean;
  targets: number[];
};
export type RewardLevel = { level: number; title: string; xp_required: number };
export type ManagedRewards = {
  enabled: boolean;
  personal_enabled: boolean;
  levels: RewardLevel[];
  rules: RewardRule[];
};

export function rewardTargets(
  rule: Pick<RewardInput, "kind" | "value">,
  startLevel: number,
  levels: number[],
) {
  if (!Number.isSafeInteger(rule.value) || rule.value < 1) return [];
  return levels.filter(
    level =>
      level > startLevel &&
      (rule.kind === "milestone"
        ? level === rule.value
        : (level - startLevel) % rule.value === 0),
  );
}

export function rewardPayload(input: RewardInput): RewardInput {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || title.length > 80)
    throw new Error("Name your reward using 1 to 80 characters.");
  if (description.length > 300)
    throw new Error("Keep notes to 300 characters or fewer.");
  if (
    !["interval", "milestone"].includes(input.kind) ||
    !Number.isSafeInteger(input.value) ||
    input.value < 1 ||
    input.value > 100
  )
    throw new Error("Choose a valid level or interval.");
  return {
    title,
    description,
    kind: input.kind,
    value: input.value,
    active: input.active,
  };
}

export async function loadManagedRewards(
  client: SupabaseClient,
  organizationId: string,
): Promise<ManagedRewards> {
  const { data, error } = await client.rpc("get_managed_circle_rewards", {
    p_organization_id: organizationId,
  });
  if (error) throw error;
  return data as ManagedRewards;
}

export async function saveOrganizationReward(
  client: SupabaseClient,
  organizationId: string,
  input: RewardInput,
  ruleId: string | null = null,
) {
  const { data, error } = await client.rpc("save_circle_reward_rule", {
    p_organization_id: organizationId,
    p_rule_id: ruleId,
    p_personal: false,
    p_reward: rewardPayload(input),
  });
  if (error) throw error;
  return data as string;
}

export async function setRewardsSettings(
  client: SupabaseClient,
  organizationId: string,
  enabled: boolean,
  personalEnabled: boolean,
) {
  const { error } = await client.rpc("set_circle_rewards_settings", {
    p_organization_id: organizationId,
    p_enabled: enabled,
    p_personal_enabled: personalEnabled,
  });
  if (error) throw error;
}
