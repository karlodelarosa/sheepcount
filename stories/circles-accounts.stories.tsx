import { useState } from "react";
import type { ComponentProps } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  AccountsPanel,
  type AccountRow,
} from "@/app/(protected)/circles/_components/accounts-panel";

const rows: AccountRow[] = [
  {
    name: "Matt Titus Dela Rosa",
    group: { name: "Canopy" },
    account: {
      id: "matt",
      personId: "matt",
      status: "active",
      kind: "generated",
      loginId: "matt-3200",
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "Erika Nicole Fernando",
    group: { name: "MLQHS" },
    account: {
      id: "erika",
      personId: "erika",
      status: "active",
      kind: "generated",
      loginId: "erika-7721",
      mustChangePassword: true,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "Ar-jay Luna",
    group: { name: "MLQHS" },
    account: {
      id: "arjay",
      personId: "arjay",
      status: "active",
      kind: "existing",
      loginId: null,
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "Shiery May Geocado",
    group: { name: "Lumina" },
    account: {
      id: "shiery",
      personId: "shiery",
      status: "active",
      kind: "existing",
      loginId: null,
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "Emmanuela Facun",
    group: { name: "Canopy" },
    account: {
      id: "emmanuela",
      personId: "emmanuela",
      status: "inactive",
      kind: "existing",
      loginId: null,
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "Paul Andrei Dela Rosa",
    account: {
      id: "paul",
      personId: "paul",
      status: "active",
      kind: "existing",
      loginId: null,
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
  {
    name: "John Karlo Dela Rosa",
    group: { name: "MLQHS" },
    account: {
      id: "john",
      personId: "john",
      status: "active",
      kind: "generated",
      loginId: "john.karlo.dela.rosa-fce1",
      mustChangePassword: false,
      createdAt: "2027-01-01",
    },
  },
];

function Demo(args: ComponentProps<typeof AccountsPanel>) {
  const [query, setQuery] = useState(args.query);
  const needle = query.trim().toLowerCase();
  return (
    <div className="p-4 sm:p-8">
      <AccountsPanel
        {...args}
        query={query}
        onQueryChange={value => {
          setQuery(value);
          args.onQueryChange(value);
        }}
        rows={args.rows.filter(({ name, account, group }) =>
          `${name} ${account.loginId ?? ""} ${group?.name ?? ""}`
            .toLowerCase()
            .includes(needle),
        )}
      />
    </div>
  );
}

const meta = {
  title: "Circles/Accounts",
  component: AccountsPanel,
  parameters: { layout: "fullscreen" },
  args: {
    rows,
    totalAccounts: rows.length,
    query: "",
    busyId: "",
    onQueryChange: fn(),
    onReset: fn(),
    onToggleAccess: fn(),
  },
  render: args => <Demo {...args} />,
} satisfies Meta<typeof AccountsPanel>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Accounts: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Temporary password")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "Reset password for Ar-jay Luna" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Reset password for Matt Titus Dela Rosa",
      }),
    );
    await expect(args.onReset).toHaveBeenCalledWith(rows[0]);
    await userEvent.click(
      canvas.getByRole("button", {
        name: "Restore access for Emmanuela Facun",
      }),
    );
    await expect(args.onToggleAccess).toHaveBeenCalledWith(rows[4]);
    await userEvent.type(
      canvas.getByRole("textbox", { name: "Search accounts" }),
      "Canopy",
    );
    await expect(
      canvas.getByRole("table").querySelectorAll("tbody tr"),
    ).toHaveLength(2);
    await userEvent.clear(
      canvas.getByRole("textbox", { name: "Search accounts" }),
    );
  },
};
export const Busy: Story = {
  args: { busyId: "matt" },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("button", {
        name: "Reset password for Matt Titus Dela Rosa",
      }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", {
        name: "Turn off access for Matt Titus Dela Rosa",
      }),
    ).toBeDisabled();
  },
};
export const Empty: Story = { args: { rows: [], totalAccounts: 0 } };
export const NoMatches: Story = { args: { query: "no matching person" } };
