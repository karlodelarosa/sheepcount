import { describe, expect, it, vi } from "vitest";
import {
  loadChallengeSubmissions,
  rejectChallengeSubmission,
  restoreChallengeSubmission,
} from "./circles-submissions";

const entry = (path: string) => ({
  id: path,
  photos: [{ path, alt_text: "A photo" }],
});

describe("challenge submissions", () => {
  it("signs private photos and keeps the list when one is unavailable", async () => {
    const createSignedUrls = vi.fn().mockResolvedValue({
      data: [
        { path: "a.webp", signedUrl: "https://signed/a" },
        { path: "b.webp", signedUrl: "" },
      ],
    });
    const client = {
      rpc: vi.fn().mockResolvedValue({
        data: { total: 2, submissions: [entry("a.webp"), entry("b.webp")] },
        error: null,
      }),
      storage: { from: () => ({ createSignedUrls }) },
    };
    const result = await loadChallengeSubmissions(
      client as never,
      "org",
      "challenge",
    );
    expect(createSignedUrls).toHaveBeenCalledWith(["a.webp", "b.webp"], 3600);
    expect(result.submissions.map(item => item.photos[0].url)).toEqual([
      "https://signed/a",
      undefined,
    ]);
  });
  it("rejects with a trimmed reason and note", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { id: "rejection", points_removed: 100 },
      error: null,
    });
    await rejectChallengeSubmission(
      { rpc } as never,
      "org",
      "post",
      " Other ",
      " Try again ",
    );
    expect(rpc).toHaveBeenCalledWith("reject_circle_challenge_submission", {
      p_organization_id: "org",
      p_feed_post_id: "post",
      p_reason: "Other",
      p_note: "Try again",
    });
  });
  it("passes on database refusals", async () => {
    const error = { message: "The member already sent a new submission" };
    const client = { rpc: async () => ({ data: null, error }) };
    await expect(
      restoreChallengeSubmission(client as never, "org", "rejection"),
    ).rejects.toEqual(error);
  });
});
