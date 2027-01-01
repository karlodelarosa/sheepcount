import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { RewardsPanel } from "@/app/(protected)/circles/_components/rewards-panel";
import { RewardsLayout } from "@/app/(protected)/circles/_components/rewards-layout";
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
function Demo({
  populated = false,
  navigation = false,
}: {
  populated?: boolean;
  navigation?: boolean;
}) {
  const [section, setSection] = useState("levels");
  const [tab, setTab] = useState("catalog");
  const [data, setData] = useState<ManagedRewards>(() =>
    populated
      ? {
          ...initial,
          personal_enabled: false,
          rules: initial.levels.slice(1).map(level => ({
            id: String(level.level),
            title: `Recognition for reaching ${level.title}.`,
            description: "",
            kind: "milestone",
            value: level.level,
            active: true,
            personal: false,
            start_level: 1,
            targets: [level.level],
          })),
        }
      : initial,
  );
  const [dialog, setDialog] = useState<{ editing: RewardRule | null } | null>(
    null,
  );
  const content = (
    <>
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
    </>
  );
  return navigation ? (
    <div className="p-4 sm:p-8">
      <RewardsLayout
        section={section}
        onSectionChange={setSection}
        shopTab={tab}
        onShopTabChange={setTab}
        personal={content}
        shop={<p>Reward shop</p>}
      />
    </div>
  ) : (
    <div className="mx-auto max-w-5xl p-4">{content}</div>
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

export const PersonalRewardsAndMilestones: Story = {
  render: () => <Demo populated navigation />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = within(
      canvas.getByRole("table", { name: "Organization rewards" }),
    );
    await expect(table.getAllByText("Active")).toHaveLength(5);
    await expect(
      canvas.getByRole("switch", { name: "Allow personal reward setup" }),
    ).not.toBeChecked();
    await userEvent.click(
      canvas.getByRole("switch", { name: "Allow personal reward setup" }),
    );
    await expect(
      canvas.getByRole("switch", { name: "Allow personal reward setup" }),
    ).toBeChecked();
    await userEvent.click(
      canvas.getByRole("switch", { name: "Levels and rewards" }),
    );
    await expect(table.getAllByText("Disabled")).toHaveLength(5);
    await userEvent.click(
      canvas.getByRole("switch", { name: "Levels and rewards" }),
    );
    await userEvent.click(canvas.getByText("Configured levels · 6"));
    await expect(
      canvas.getByText("Level 2 · Taking Root · 100 XP"),
    ).toBeVisible();
    await userEvent.click(canvas.getByText("Configured levels · 6"));
  },
};
