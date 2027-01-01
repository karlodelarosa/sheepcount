import type { SupabaseClient } from "@supabase/supabase-js";

export type ChallengeInput = {
  title: string;
  mission: string;
  details: string;
  icebreaker: string;
  startDate: string;
  requiresPhoto: boolean;
  badgeKey: "hello" | "faith" | "word" | "leaders" | "gratitude";
  badgeTitle: string;
};
export type OrganizationChallenge = {
  id: string;
  week: number;
  title: string;
  mission: string;
  starts_at: string;
  ends_at: string;
  published: boolean;
  details: string[];
  icebreaker: string;
  requires_photo: boolean;
  badge_key: ChallengeInput["badgeKey"];
  badge_title: string;
};
export type ManagedChallengeSchedule = {
  enabled: boolean;
  challenges: OrganizationChallenge[];
};

export function challengeDates(date: string) {
  const start = new Date(`${date}T00:00:00+08:00`);
  const day = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(start.getTime()) ||
    day.toISOString().slice(0, 10) !== date ||
    day.getUTCDay() !== 1
  ) {
    throw new Error("Choose a Monday for the challenge start date.");
  }
  return {
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + 7 * 86400000).toISOString(),
  };
}

export async function loadOrganizationChallenges(
  client: SupabaseClient,
  organizationId: string,
): Promise<ManagedChallengeSchedule> {
  const { data, error } = await client.rpc(
    "get_managed_circle_weekly_challenges",
    { p_organization_id: organizationId },
  );
  if (error) throw error;
  return data as ManagedChallengeSchedule;
}

export async function createOrganizationChallenge(
  client: SupabaseClient,
  organizationId: string,
  input: ChallengeInput,
) {
  const { data, error } = await client.rpc("create_circle_weekly_challenge", {
    p_organization_id: organizationId,
    p_challenge: challengePayload(input),
  });
  if (error) throw error;
  return data as string;
}

function challengePayload(input: ChallengeInput) {
  return {
    title: input.title.trim(),
    mission: input.mission.trim(),
    details: input.details
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean),
    icebreaker: input.icebreaker.trim(),
    ...challengeDates(input.startDate),
    requires_photo: input.requiresPhoto,
    badge_key: input.badgeKey,
    badge_title: input.badgeTitle.trim(),
  };
}

export function challengeToInput(
  challenge: OrganizationChallenge,
): ChallengeInput {
  return {
    title: challenge.title,
    mission: challenge.mission,
    details: challenge.details.join("\n"),
    icebreaker: challenge.icebreaker,
    startDate: new Date(Date.parse(challenge.starts_at) + 8 * 3600000)
      .toISOString()
      .slice(0, 10),
    requiresPhoto: challenge.requires_photo,
    badgeKey: challenge.badge_key,
    badgeTitle: challenge.badge_title,
  };
}

export function challengeStatus(
  challenge: OrganizationChallenge,
  enabled: boolean,
  now: number,
) {
  if (!enabled || !challenge.published) return "Disabled";
  return Date.parse(challenge.starts_at) > now ? "Scheduled" : "Published";
}

export async function updateOrganizationChallenge(
  client: SupabaseClient,
  organizationId: string,
  challengeId: string,
  input: ChallengeInput,
) {
  const { data, error } = await client.rpc("update_circle_weekly_challenge", {
    p_organization_id: organizationId,
    p_challenge_id: challengeId,
    p_challenge: challengePayload(input),
  });
  if (error) throw error;
  return data as string;
}
