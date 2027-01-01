import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { RewardsPanel } from "@/app/(protected)/circles/_components/rewards-panel";
import { RewardDialog } from "@/app/(protected)/circles/_components/reward-dialog";
import {
  rewardTargets,
  type ManagedRewards,
  type RewardRule,
} from "@/lib/supabase/circles-rewards";

const initial: ManagedRewards = {
  enabled: true,
  personal_enabled: true,
  levels: [
    "Getting Started",
    "Taking Root",
    "Growing Together",
    "Branching Out",
    "Bearing Fruit",
    "Standing Firm",
  ].map((title, index) => ({
    level: index + 1,
    title,
    xp_required: [0, 100, 300, 600, 1000, 1500][index],
  })),
  rules: [],
};
function Demo() {
  const [data, setData] = useState(initial);
  const [dialog, setDialog] = useState<{ editing: RewardRule | null } | null>(
    null,
  );
  return (
    <div className="mx-auto max-w-5xl p-4">
      <RewardsPanel
        data={data}
        onRefresh={() => {}}
        onToggle={(enabled, personal_enabled) =>
          setData(previous => ({ ...previous, enabled, personal_enabled }))
        }
        onCreate={() => setDialog({ editing: null })}
        onEdit={editing => setDialog({ editing })}
      />
      {dialog && (
        <RewardDialog
          levels={data.levels}
          editing={dialog.editing}
          onClose={() => setDialog(null)}
          onSave={async input => {
            const rule = {
              ...input,
              id: dialog.editing?.id ?? String(data.rules.length),
              personal: false,
              start_level: 1,
              targets: rewardTargets(
                input,
                1,
                data.levels.map(level => level.level),
              ),
            };
            setData(previous => ({
              ...previous,
              rules: dialog.editing
                ? previous.rules.map(existing =>
                    existing.id === rule.id ? rule : existing,
                  )
                : [...previous.rules, rule],
            }));
          }}
        />
      )}
    </div>
  );
}
const meta = {
  title: "Circles/Rewards",
  component: Demo,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Setup: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      canvas.getByRole("button", { name: "Create reward" }),
    );
    await userEvent.type(
      body.getByLabelText("What is the reward?"),
      "A new book",
    );
    await userEvent.click(body.getByRole("button", { name: "Continue" }));
    await userEvent.clear(body.getByLabelText("Levels between rewards"));
    await userEvent.type(body.getByLabelText("Levels between rewards"), "2");
    await expect(body.getByText("Unlocks at level 3, level 5.")).toBeVisible();
    await userEvent.click(body.getByRole("button", { name: "Continue" }));
    await userEvent.click(body.getByRole("button", { name: "Set reward" }));
    await expect(
      canvas.getByRole("heading", { name: "A new book" }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Edit A new book" }),
    );
    await userEvent.click(body.getByRole("button", { name: "Continue" }));
    await userEvent.selectOptions(
      body.getByLabelText("When does it unlock?"),
      "milestone",
    );
    await userEvent.selectOptions(body.getByLabelText("Milestone level"), "5");
    await userEvent.click(body.getByRole("button", { name: "Continue" }));
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(canvas.getByText("At level 5")).toBeVisible();
  },
};
