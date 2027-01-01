import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { OrganizationChallengesList } from "@/app/(protected)/circles/_components/organization-challenges-list";
import { CreateChallengeDialog } from "@/app/(protected)/circles/_components/create-challenge-dialog";
import {
  challengeDates,
  challengeToInput,
  type ManagedChallengeSchedule,
  type OrganizationChallenge,
} from "@/lib/supabase/circles-challenges";

const missions = [
  [
    "Hello, Circles!",
    "Take a selfie and introduce yourself to the Circles community.",
    "hello",
  ],
  [
    "Share Jesus",
    "Share Jesus with a friend and post about your experience in Circles.",
    "faith",
  ],
  [
    "Into the Word",
    "Read John chapter 4 and post your personal reflection.",
    "word",
  ],
  [
    "Find the Leaders",
    "Find all your Circle leaders and take a selfie with each of them.",
    "leaders",
  ],
  [
    "Three Blessings",
    "Share three things you are grateful to God for this week.",
    "gratitude",
  ],
] as const;
const initialSchedule: ManagedChallengeSchedule = {
  enabled: false,
  challenges: missions.map(([title, mission, badge_key], i) => ({
    id: String(i + 1),
    week: i + 1,
    title,
    mission,
    badge_key,
    badge_title: title,
    ...challengeDates(
      ["2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11", "2027-01-18"][i],
    ),
    details: ["Complete the mission", "Share your experience"],
    icebreaker: "What did you learn?",
    requires_photo: false,
    published: true,
  })),
};
function ChallengeDemo() {
  const [schedule, setSchedule] = useState(initialSchedule);
  const [editing, setEditing] = useState<OrganizationChallenge | null>(null);
  return (
    <div className="p-4">
      <OrganizationChallengesList schedule={schedule} onEdit={setEditing} />
      {editing && (
        <CreateChallengeDialog
          key={editing.id}
          open
          onOpenChange={open => {
            if (!open) setEditing(null);
          }}
          initialInput={challengeToInput(editing)}
          onCreate={async input => {
            setSchedule(previous => ({
              ...previous,
              challenges: previous.challenges.map(challenge =>
                challenge.id === editing.id
                  ? {
                      ...challenge,
                      title: input.title,
                      mission: input.mission,
                      details: input.details.split("\n"),
                      icebreaker: input.icebreaker,
                      ...challengeDates(input.startDate),
                      requires_photo: input.requiresPhoto,
                      badge_key: input.badgeKey,
                      badge_title: input.badgeTitle,
                    }
                  : challenge,
              ),
            }));
          }}
        />
      )}
    </div>
  );
}
const meta = {
  title: "Circles/Organization challenges",
  component: ChallengeDemo,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof ChallengeDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Layout: Story = {};
export const SearchAndFilters: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("list", { name: "Challenges" }).children,
    ).toHaveLength(5);
    await userEvent.type(canvas.getByRole("searchbox"), "blessings");
    await expect(
      canvas.getByRole("list", { name: "Challenges" }).children,
    ).toHaveLength(1);
    await userEvent.clear(canvas.getByRole("searchbox"));
    await userEvent.click(canvas.getByRole("button", { name: "Published 0" }));
    await expect(
      canvas.getByText("No challenges match your filters."),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Disabled 5" }));
    await expect(
      canvas.getByRole("list", { name: "Challenges" }).children,
    ).toHaveLength(5);
    await userEvent.click(canvas.getByRole("combobox", { name: "Time Range" }));
    await userEvent.click(
      within(canvasElement.ownerDocument.body).getByRole("option", {
        name: "Past Weeks",
      }),
    );
    await expect(
      canvas.getByRole("list", { name: "Challenges" }).children.length,
    ).toBeGreaterThanOrEqual(1);
  },
};
export const EditExisting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Three Blessings" }),
    );
    await userEvent.click(
      body.getByRole("menuitem", { name: "Edit challenge" }),
    );
    await expect(body.getByLabelText("Title", { exact: true })).toHaveValue(
      "Three Blessings",
    );
    await expect(
      body.getByLabelText("Start date (Monday, Manila time)"),
    ).toHaveValue("2027-01-18");
    await expect(
      body.getByLabelText("Mission steps (one per line)"),
    ).toHaveValue("Complete the mission\nShare your experience");
    await waitFor(() =>
      expect(body.getByLabelText("Title", { exact: true })).toHaveFocus(),
    );
    await userEvent.clear(body.getByLabelText("Title", { exact: true }));
    await userEvent.type(
      body.getByLabelText("Title", { exact: true }),
      "Updated blessings",
    );
    await expect(body.getByLabelText("Title", { exact: true })).toHaveValue(
      "Updated blessings",
    );
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(
      canvas.getByRole("button", { name: "Updated blessings" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("list", { name: "Challenges" }).children,
    ).toHaveLength(5);
  },
};
