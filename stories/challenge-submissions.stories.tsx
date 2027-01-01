import { useCallback, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { ChallengeSubmissionsDialog } from "@/app/(protected)/circles/_components/challenge-submissions";
import type { ChallengeSubmission } from "@/lib/supabase/circles-submissions";

const photo = (color: string, label: string) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="${color}"/><text x="200" y="155" text-anchor="middle" font-size="28" fill="#fff">${label}</text></svg>`)}`;
const base: ChallengeSubmission = {
  id: "1",
  status: "accepted",
  feed_post_id: "post-1",
  member_name: "Ana Santos",
  circle_name: "North Circle",
  body: "Here we are after Friday's gathering!",
  submitted_at: "2026-12-30T10:00:00Z",
  late: false,
  photos: [
    { path: "a", alt_text: "Our circle", url: photo("#3b7a57", "Circle") },
  ],
  reason: null,
  note: null,
  rejected_at: null,
  rejected_by_name: null,
  points_removed: 0,
  can_restore: false,
};
const initial: ChallengeSubmission[] = [
  base,
  {
    ...base,
    id: "2",
    feed_post_id: "post-2",
    member_name: "Ben Cruz",
    body: "My circle",
    late: true,
    photos: [
      { path: "b", alt_text: "A parked car", url: photo("#7a3b3b", "Car") },
      { path: "c", alt_text: "Missing photo" },
    ],
  },
];

function Demo({ refuse = false }: { refuse?: boolean }) {
  const entries = useRef(initial);
  const [open, setOpen] = useState(true);
  const load = useCallback(
    async () => ({
      total: entries.current.length,
      submissions: entries.current,
    }),
    [],
  );
  if (!open) return <p>Closed</p>;
  return (
    <ChallengeSubmissionsDialog
      challenge={{
        title: "Find the Leaders",
        mission: "Upload a photo of your Circle.",
      }}
      onLoad={load}
      onClose={() => setOpen(false)}
      onReject={async (postId, reason, note) => {
        if (refuse) throw { message: "This submission was already reviewed." };
        entries.current = entries.current.map(entry =>
          entry.feed_post_id === postId
            ? {
                ...entry,
                status: "rejected",
                reason,
                note,
                rejected_at: "2027-01-02T04:00:00Z",
                rejected_by_name: "Admin One",
                points_removed: 100,
                can_restore: true,
              }
            : entry,
        );
      }}
      onRestore={async id => {
        entries.current = entries.current.map(entry =>
          entry.id === id ? { ...entry, status: "accepted" } : entry,
        );
      }}
    />
  );
}
const meta = {
  title: "Circles/Challenge submissions",
  component: Demo,
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;

const openReject = async () => {
  await userEvent.click(
    await screen.findByRole("button", {
      name: "Reject submission from Ben Cruz",
    }),
  );
  return within(
    screen.getByRole("form", { name: "Reject submission from Ben Cruz" }),
  );
};

export const Review: Story = {};
export const RejectAndUndo: Story = {
  play: async () => {
    const form = await openReject();
    await userEvent.selectOptions(
      form.getByLabelText("Reason"),
      "Photo doesn't match the challenge",
    );
    await userEvent.type(
      form.getByLabelText(/Note to the member/),
      "Please show your Circle",
    );
    await userEvent.click(
      form.getByRole("button", { name: "Reject submission" }),
    );
    await screen.findByText(/100 points taken back/);
    await userEvent.click(screen.getByRole("button", { name: /^Rejected/ }));
    await expect(
      screen.getByRole("list", { name: "Submissions" }).children,
    ).toHaveLength(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Undo rejection for Ben Cruz" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Restore submission" }),
    );
    await waitFor(() =>
      expect(
        screen.getByText("No submissions match this view."),
      ).toBeInTheDocument(),
    );
  },
};
export const RefusedRejection: Story = {
  args: { refuse: true },
  play: async () => {
    const form = await openReject();
    await userEvent.selectOptions(form.getByLabelText("Reason"), "Other");
    await userEvent.type(form.getByLabelText(/Note to the member/), "Redo");
    await userEvent.click(
      form.getByRole("button", { name: "Reject submission" }),
    );
    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "already reviewed",
    );
  },
};
