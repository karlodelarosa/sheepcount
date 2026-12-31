import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { EnrollParticipantDialog } from "@/app/(protected)/discipleship/_components/enroll-participant-dialog";
import { Button } from "@/components/ui/button";
import type { Person } from "@/lib/people";
import type {
  DiscipleshipTrack,
  DiscipleshipEnrollment,
  EnrollInTrackInput,
} from "@/lib/supabase/discipleship";

const person = { id: "person-1", name: "John Karlo Dela Rosa" } as Person;
const mentor = { id: "mentor-1", name: "Alex Rivera" } as Person;
const program: DiscipleshipTrack = {
  id: "program-1",
  name: "Foundations",
  description: "",
  category: "Foundation",
  duration: "",
  schedule: "",
  leaderPersonId: null,
  color: "blue",
  sortOrder: 0,
  isDefault: false,
  isActive: true,
  status: "active",
};

const meta = {
  title: "People/Program enrollment",
  component: EnrollParticipantDialog,
  args: {
    open: true,
    onOpenChange: fn(),
    trackId: null,
    fixedPerson: person,
    people: [person, mentor],
    tracks: [program],
    enrollments: [],
    isSaving: false,
    onEnroll: fn<
      (input: EnrollInTrackInput) => Promise<DiscipleshipEnrollment | null>
    >(async () => null),
  },
} satisfies Meta<typeof EnrollParticipantDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const EnrollFromProfile: Story = {
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() => expect(body.getByText(person.name)).toBeVisible());
    await expect(
      body.queryByRole("combobox", { name: "Select Person" }),
    ).toBeNull();
    await expect(
      await body.findByRole("button", { name: "Enroll in Program" }),
    ).toBeDisabled();
    await userEvent.click(body.getByRole("combobox", { name: "Program" }));
    await userEvent.click(body.getByRole("option", { name: "Foundations" }));
    await userEvent.click(
      body.getByRole("combobox", { name: "Role in Program" }),
    );
    await userEvent.click(
      body.getByRole("option", { name: "Learner (Being Discipled)" }),
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Enroll in Program" }),
    );
    await expect(args.onEnroll).toHaveBeenCalledWith({
      trackId: program.id,
      personId: person.id,
      role: "Learner",
      mentorPersonId: undefined,
    });
    // A failed save preserves the selection so it can be retried.
    await expect(
      body.getByRole("combobox", { name: "Program" }),
    ).toHaveTextContent("Foundations");
  },
};

export const MentorshipRequiresMentor: Story = {
  args: { tracks: [{ ...program, category: "Mentorship" }] },
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("combobox", { name: "Program" }));
    await userEvent.click(body.getByRole("option", { name: "Foundations" }));
    await userEvent.click(
      body.getByRole("combobox", { name: "Role in Program" }),
    );
    await userEvent.click(
      body.getByRole("option", { name: "Learner (Being Discipled)" }),
    );
    await expect(
      await body.findByRole("button", { name: "Enroll in Program" }),
    ).toBeDisabled();
    await userEvent.click(body.getByRole("combobox", { name: "Mentor *" }));
    await expect(body.queryByRole("option", { name: person.name })).toBeNull();
    await userEvent.click(body.getByRole("option", { name: mentor.name }));
    await userEvent.click(
      await body.findByRole("button", { name: "Enroll in Program" }),
    );
    await expect(args.onEnroll).toHaveBeenCalledWith({
      trackId: program.id,
      personId: person.id,
      role: "Learner",
      mentorPersonId: mentor.id,
    });
  },
};

export const NoAvailablePrograms: Story = {
  args: {
    tracks: [
      program,
      { ...program, id: "finished", status: "finished" },
      { ...program, id: "inactive", isActive: false },
    ],
    enrollments: [
      {
        id: "enrollment",
        trackId: program.id,
        personId: person.id,
        role: "Learner",
        status: "completed",
        mentorPersonId: null,
        completedAt: "2026-12-01",
        enrolledDate: "2026-01-01",
        currentModule: "",
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() =>
      expect(
        body.getByText(
          "No available programs. This person may already be enrolled, or all programs are finished or inactive.",
        ),
      ).toBeVisible(),
    );
    await expect(
      await body.findByRole("button", { name: "Enroll in Program" }),
    ).toBeDisabled();
  },
};

export const SuccessfulEnrollment: Story = {
  args: {
    onEnroll: fn(async (input: EnrollInTrackInput) => ({
      ...input,
      role: input.role ?? "Learner",
      id: "new",
      mentorPersonId: null,
      status: "active" as const,
      enrolledDate: "2027-01-01",
      currentModule: "",
      completedAt: null,
    })),
  },
  render: function Demo(args) {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Enroll in program</Button>
        <EnrollParticipantDialog {...args} open={open} onOpenChange={setOpen} />
      </>
    );
  },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("combobox", { name: "Program" }));
    await userEvent.click(body.getByRole("option", { name: "Foundations" }));
    await userEvent.click(
      body.getByRole("combobox", { name: "Role in Program" }),
    );
    await userEvent.click(
      body.getByRole("option", { name: "Guide (Discipling Others)" }),
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Enroll in Program" }),
    );
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await userEvent.click(
      body.getByRole("button", { name: "Enroll in program" }),
    );
    await expect(
      body.getByRole("combobox", { name: "Program" }),
    ).toHaveTextContent("Choose a program");
  },
};

export const EnrollFromProgram: Story = {
  args: { fixedPerson: undefined, trackId: program.id },
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      await body.findByRole("combobox", { name: "Select Person" }),
    );
    await userEvent.click(body.getByRole("option", { name: person.name }));
    await userEvent.click(
      await body.findByRole("combobox", { name: "Role in Program" }),
    );
    await userEvent.click(
      body.getByRole("option", { name: "Guide (Discipling Others)" }),
    );
    await userEvent.click(
      await body.findByRole("button", { name: "Enroll in Program" }),
    );
    await expect(args.onEnroll).toHaveBeenCalledWith({
      trackId: program.id,
      personId: person.id,
      role: "Guide",
      mentorPersonId: undefined,
    });
  },
};
