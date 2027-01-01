import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { OutreachWorkspace } from "@/app/(protected)/outreach/_components/outreach-workspace";
import type { OutreachContact } from "@/lib/supabase/outreach";

const contact = (
  id: string,
  firstName: string,
  lastName: string,
  overrides: Partial<OutreachContact> = {},
): OutreachContact => ({
  id,
  personId: null,
  firstName,
  lastName,
  name: `${firstName} ${lastName}`.trim(),
  phone: "",
  email: "",
  socialContact: "",
  place: "UP Diliman",
  wantsFollowUp: false,
  ...overrides,
});

const record = fn();
const moveToPeople = fn();

const meta = {
  title: "Outreach/Workspace",
  component: OutreachWorkspace,
  parameters: { layout: "fullscreen", nextjs: { appDirectory: true } },
  decorators: [
    Story => (
      <main
        data-app-density="compact"
        className="min-h-screen bg-background p-4 lg:p-5"
      >
        <Story />
      </main>
    ),
  ],
  beforeEach: () => {
    record.mockReset();
    moveToPeople.mockReset();
  },
  args: {
    data: {
      campaigns: [
        {
          id: "campus",
          name: "Campus Ministry",
          location: "UP Diliman",
          targetCount: 5,
          startsOn: "2027-01-01",
          endsOn: "2027-03-31",
        },
        {
          id: "street",
          name: "Market Evangelism",
          location: "",
          targetCount: 50,
          startsOn: "2027-01-10",
          endsOn: "",
        },
      ],
      contacts: [
        contact("juan", "Juan", "Dela Cruz", {
          phone: "0917 123 4567",
          socialContact: "@juan.dc",
          wantsFollowUp: true,
        }),
        contact("ana", "Ana", ""),
        contact("maria", "Maria", "Santos", {
          personId: "p1",
          phone: "0918 555 0101",
        }),
      ],
      encounters: [
        {
          id: "1",
          contactId: "juan",
          campaignId: "campus",
          metByPersonId: null,
          metOn: "2027-01-02",
          notes: "Open to Bible study",
        },
        {
          id: "2",
          contactId: "juan",
          campaignId: "campus",
          metByPersonId: null,
          metOn: "2027-01-01",
          notes: "",
        },
        {
          id: "3",
          contactId: "ana",
          campaignId: "campus",
          metByPersonId: null,
          metOn: "2027-01-02",
          notes: "",
        },
        {
          id: "4",
          contactId: "maria",
          campaignId: "campus",
          metByPersonId: null,
          metOn: "2027-01-02",
          notes: "",
        },
      ],
    },
    people: [],
    isAdmin: true,
    isSaving: false,
    actions: {
      record,
      moveToPeople,
      updateContact: fn(async () => true),
      mergeContacts: fn(async () => true),
      removeContact: fn(async () => true),
      saveCampaign: fn(async () => true),
    },
    onViewPerson: fn(),
  },
} satisfies Meta<typeof OutreachWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Directory: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("progressbar", { name: "Campus Ministry progress" }),
    ).toHaveAttribute("aria-valuenow", "40");
    await expect(canvas.getByText("+1 without contact details")).toBeVisible();
  },
};

export const Empty: Story = {
  args: { data: { campaigns: [], contacts: [], encounters: [] } },
};

export const DuplicateIsCountedOnce: Story = {
  play: async ({ canvasElement }) => {
    record
      .mockResolvedValueOnce({
        status: "duplicate",
        matches: [
          {
            contactId: "juan",
            personId: null,
            name: "Juan Dela Cruz",
            phone: "0917 123 4567",
            place: "UP Diliman",
            reasons: ["phone"],
          },
        ],
      })
      .mockResolvedValueOnce({ status: "saved" });

    await userEvent.click(
      within(canvasElement).getByRole("button", { name: "Record Contact" }),
    );
    const dialog = within(await screen.findByRole("dialog"));
    await userEvent.type(dialog.getByLabelText("First Name"), "Johnny");
    await userEvent.type(dialog.getByLabelText(/^Phone/), "+639171234567");
    await userEvent.type(dialog.getByLabelText(/^Campus or place/), "UP");
    await userEvent.click(dialog.getByRole("button", { name: "Save & next" }));

    await expect(
      await dialog.findByText("Is this the same person?"),
    ).toBeVisible();
    await userEvent.click(
      dialog.getByRole("button", { name: "Same person as Juan Dela Cruz" }),
    );
    await expect(record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        resolution: { contactId: "juan", personId: null },
      }),
    );
    // Ready for the next name, keeping the place.
    await expect(await dialog.findByLabelText("First Name")).toHaveValue("");
    await expect(dialog.getByLabelText(/^Campus or place/)).toHaveValue("UP");
  },
};

export const LogAnotherMeeting: Story = {
  play: async ({ canvasElement }) => {
    record.mockResolvedValueOnce({ status: "saved" });
    await userEvent.click(
      within(canvasElement).getByRole("button", {
        name: "View Juan Dela Cruz",
      }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Log meeting" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Save meeting" }),
    );
    await expect(record).toHaveBeenLastCalledWith(
      expect.objectContaining({
        contact: undefined,
        resolution: { contactId: "juan" },
      }),
    );
  },
};

export const MemberAccess: Story = {
  args: { isAdmin: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.queryByRole("button", { name: "New Campaign" }),
    ).toBeNull();
    await userEvent.click(
      canvas.getByRole("button", { name: "Actions for Juan Dela Cruz" }),
    );
    const move = await screen.findByRole("menuitem", {
      name: "Move to People",
    });
    // The menu fades in.
    await waitFor(() => expect(move).toBeVisible());
    await expect(screen.queryByRole("menuitem", { name: "Delete" })).toBeNull();
  },
};
