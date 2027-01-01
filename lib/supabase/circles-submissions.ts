import type { SupabaseClient } from "@supabase/supabase-js";

export const rejectionReasons = [
  "Photo doesn't match the challenge",
  "Photo is unclear or can't be seen",
  "Challenge wasn't completed",
  "Not appropriate to share",
  "Other",
] as const;

export type ChallengeSubmission = {
  id: string;
  /** "hidden" is a completed challenge whose post a moderator has hidden. */
  status: "accepted" | "hidden" | "rejected";
  feed_post_id: string | null;
  member_name: string;
  circle_name: string | null;
  body: string | null;
  submitted_at: string;
  late: boolean;
  photos: { path: string; alt_text: string; url?: string }[];
  reason: string | null;
  note: string | null;
  rejected_at: string | null;
  rejected_by_name: string | null;
  points_removed: number;
  can_restore: boolean;
};
export type ChallengeSubmissions = {
  /** All submissions; at most the latest 200 are listed. */
  total: number;
  submissions: ChallengeSubmission[];
};

export async function loadChallengeSubmissions(
  client: SupabaseClient,
  organizationId: string,
  challengeId: string,
): Promise<ChallengeSubmissions> {
  const { data, error } = await client.rpc(
    "get_managed_circle_challenge_submissions",
    { p_organization_id: organizationId, p_challenge_id: challengeId },
  );
  if (error) throw error;
  const result = data as ChallengeSubmissions;
  const paths = result.submissions.flatMap(entry =>
    entry.photos.map(photo => photo.path),
  );
  if (!paths.length) return result;
  // A photo that cannot be signed is shown as unavailable, not as a failed list.
  const { data: signed } = await client.storage
    .from("circle-feed-media")
    .createSignedUrls(paths, 3600);
  const urls = new Map(
    (signed ?? []).map(entry => [entry.path, entry.signedUrl]),
  );
  return {
    ...result,
    submissions: result.submissions.map(entry => ({
      ...entry,
      photos: entry.photos.map(photo => ({
        ...photo,
        url: urls.get(photo.path) || undefined,
      })),
    })),
  };
}

export async function rejectChallengeSubmission(
  client: SupabaseClient,
  organizationId: string,
  feedPostId: string,
  reason: string,
  note: string,
) {
  const { data, error } = await client.rpc(
    "reject_circle_challenge_submission",
    {
      p_organization_id: organizationId,
      p_feed_post_id: feedPostId,
      p_reason: reason.trim(),
      p_note: note.trim(),
    },
  );
  if (error) throw error;
  return data as { id: string; points_removed: number };
}

export async function restoreChallengeSubmission(
  client: SupabaseClient,
  organizationId: string,
  rejectionId: string,
) {
  const { error } = await client.rpc("restore_circle_challenge_submission", {
    p_organization_id: organizationId,
    p_rejection_id: rejectionId,
  });
  if (error) throw error;
}
