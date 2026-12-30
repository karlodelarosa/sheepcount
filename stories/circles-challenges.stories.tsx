import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { CreateChallengeDialog } from "@/app/(protected)/circles/_components/create-challenge-dialog";
import { challengeDates } from "@/lib/supabase/circles-challenges";

function ChallengeDemo({ fail = false }: { fail?: boolean }) {
  const [open, setOpen] = useState(true);
  return (
    <CreateChallengeDialog
      open={open}
      onOpenChange={setOpen}
      onCreate={async input => {
        challengeDates(input.startDate);
        if (fail)
          throw new Error(
            "That week already has a challenge. Choose another Monday.",
          );
      }}
    />
  );
}
const meta = {
  title: "Circles/Create organization challenge",
  component: ChallengeDemo,
} satisfies Meta<typeof ChallengeDemo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Create: Story = {};
export const DuplicateWeek: Story = { args: { fail: true } };
