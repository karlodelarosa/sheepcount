import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within, waitFor } from "storybook/test";
import { AddPersonDialog } from "@/app/(protected)/people/_components/add-person-dialog";
import { ChangeMembershipDialog } from "@/app/(protected)/people/_components/change-membership-dialog";

const meta = {
  title: "People/201 file and church work",
  component: ChangeMembershipDialog,
  args: {
    open: true,
    onOpenChange: fn(),
    personName: "Jamie Rivera",
    currentMembershipType: "Attender",
    has201File: false,
    isWorkingInChurch: false,
    memberSince: "",
    onConfirm: fn(),
  },
} satisfies Meta<typeof ChangeMembershipDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AttenderToVolunteer: Story = {
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await expect(
      body.getByRole("button", { name: "Save changes" }),
    ).toBeDisabled();
    await userEvent.click(
      body.getByRole("checkbox", { name: "Working in church" }),
    );
    await waitFor(() =>
      expect(body.getByText("Volunteer", { exact: true })).toBeVisible(),
    );
    await expect(
      body.getByRole("checkbox", { name: "Has 201 file" }),
    ).not.toBeChecked();
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { has201File: false, isWorkingInChurch: true },
      undefined,
    );
  },
};

export const VolunteerToWorker: Story = {
  args: { currentMembershipType: "Volunteer Worker", isWorkingInChurch: true },
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("checkbox", { name: "Has 201 file" }));
    await waitFor(() =>
      expect(body.getByText("Worker", { exact: true })).toBeVisible(),
    );
    await expect(
      body.getByRole("checkbox", { name: "Working in church" }),
    ).toBeChecked();
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { has201File: true, isWorkingInChurch: true },
      "",
    );
  },
};

export const WorkerToMember: Story = {
  args: {
    currentMembershipType: "Worker",
    has201File: true,
    isWorkingInChurch: true,
  },
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(
      body.getByRole("checkbox", { name: "Working in church" }),
    );
    await waitFor(() =>
      expect(body.getByText("Member", { exact: true })).toBeVisible(),
    );
    await expect(
      body.getByRole("checkbox", { name: "Has 201 file" }),
    ).toBeChecked();
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { has201File: true, isWorkingInChurch: false },
      undefined,
    );
  },
};

export const WorkerToVolunteer: Story = {
  args: {
    currentMembershipType: "Worker",
    has201File: true,
    isWorkingInChurch: true,
  },
  play: async ({ args, canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(body.getByRole("checkbox", { name: "Has 201 file" }));
    await waitFor(() =>
      expect(body.getByText("Volunteer", { exact: true })).toBeVisible(),
    );
    await userEvent.click(body.getByRole("button", { name: "Save changes" }));
    await expect(args.onConfirm).toHaveBeenCalledWith(
      { has201File: false, isWorkingInChurch: true },
      undefined,
    );
  },
};

const addPerson = fn(async () => false);
export const AddVolunteer: Story = {
  render: () => <AddPersonDialog open onOpenChange={fn()} onAdd={addPerson} />,
  play: async ({ canvasElement }) => {
    addPerson.mockClear();
    const body = within(canvasElement.ownerDocument.body);
    await waitFor(() =>
      expect(body.getByRole("textbox", { name: "First Name" })).toHaveFocus(),
    );
    await userEvent.type(
      body.getByRole("textbox", { name: "First Name" }),
      "Jamie",
    );
    await userEvent.type(
      body.getByRole("textbox", { name: "Last Name" }),
      "Rivera",
    );
    await userEvent.click(
      body.getByRole("checkbox", { name: "Working in church" }),
    );
    await userEvent.click(body.getByRole("button", { name: "Add & close" }));
    await expect(addPerson).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: "Jamie",
        lastName: "Rivera",
        has201File: false,
        isWorkingInChurch: true,
        membershipType: "Volunteer Worker",
      }),
      { addAnother: false },
    );
    // A failed save preserves both independent fields for retry.
    await expect(
      body.getByRole("checkbox", { name: "Working in church" }),
    ).toBeChecked();
    await expect(
      body.getByRole("checkbox", { name: "Has 201 file" }),
    ).not.toBeChecked();
  },
};
