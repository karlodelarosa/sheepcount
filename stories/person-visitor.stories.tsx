import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PersonOverviewSection } from "@/app/(protected)/people/_components/person-overview-section";
import type { Person } from "@/lib/people";

const person: Person = {
  id: "visitor-1",
  memberId: "",
  firstName: "Jamie",
  middleName: "",
  lastName: "Rivera",
  name: "Jamie Rivera",
  phone: "",
  socialContact: "",
  birthdate: "",
  gender: null,
  isProspect: false,
  isVisitor: true,
  role: "Single",
  householdId: null,
  householdName: "",
  email: "",
  age: 0,
  joinDate: "2027-01-01",
  firstAttendance: "2027-01-01",
  memberSince: "",
  status: "Active",
  membershipType: "Attender",
  evangelismStage: "First-time Attendee",
  lastAttendance: "2027-01-01",
};

const meta = {
  title: "People/Visitor tag",
  component: PersonOverviewSection,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    personId: person.id,
    person,
    pastoralStatus: {
      level: "needs_follow_up",
      label: "Needs follow-up",
      description: "No follow-up logged yet",
      daysSinceLastSeen: 1,
      lastSeenDate: "2027-01-01",
      suggestedAction: "",
    },
    isEditing: false,
    isSaving: false,
    editRole: "Single",
    editStatus: "Active",
    editGender: "",
    onEditRoleChange: fn(),
    onEditStatusChange: fn(),
    onEditGenderChange: fn(),
    onUpdate: event => {
      event.preventDefault();
      submitted(new FormData(event.currentTarget).get("isVisitor") === "on");
    },
    householdMembers: [],
    hasHousehold: false,
    inFamilyHousehold: false,
    onHouseholdAssignClick: fn(),
    onCreateMemberId: fn(),
    lifeGroups: [],
  },
} satisfies Meta<typeof PersonOverviewSection>;

const submitted = fn();
export default meta;
type Story = StoryObj<typeof meta>;

export const VisitorDetails: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Visitor")).toBeVisible();
    await expect(canvas.queryByText("Needs follow-up")).toBeNull();
    await expect(
      canvas.getByText(
        "Excluded from the member journey and its follow-up lists",
      ),
    ).toBeVisible();
  },
};

export const EditVisitor: Story = {
  args: { isEditing: true },
  play: async ({ canvasElement }) => {
    submitted.mockClear();
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole("checkbox", { name: "Visitor" });
    await expect(checkbox).toBeChecked();
    await userEvent.click(checkbox);
    await userEvent.click(canvas.getByRole("button", { name: "Save Changes" }));
    await expect(submitted).toHaveBeenLastCalledWith(false);
    await userEvent.click(checkbox);
    await userEvent.click(canvas.getByRole("button", { name: "Save Changes" }));
    await expect(submitted).toHaveBeenLastCalledWith(true);
  },
};
