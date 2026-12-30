import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { manageCirclesAccount } from "./circles-provisioning";

const kevin = {
  id: "p1",
  organization_id: "o1",
  first_name: "Kevin",
  last_name: "Buelva",
  status: "Active",
};
const kevinLink = {
  id: "l1",
  user_id: "u-kevin",
  account_kind: "generated",
  login_id: "kevin.buelva",
};

type Row = Record<string, unknown>;
type RowWrite = (row: Row) => Promise<{ error: Error | null }>;

type Options = {
  person?: typeof kevin | null;
  link?: typeof kevinLink | null;
  members?: { id: string }[];
  leaders?: { personId: string }[];
  isAdmin?: boolean;
  isEnabled?: boolean;
  takenEmails?: string[];
  loginEmail?: string;
  insertError?: Error | null;
};

function setup({
  person = kevin,
  link = null,
  members = [{ id: "cm1" }],
  leaders = [],
  isAdmin = true,
  isEnabled = true,
  takenEmails = [],
  loginEmail = "kevin.buelva@members.circles.elgchurch.com",
  insertError = null,
}: Options = {}) {
  const ok = (data: unknown) => ({ data, error: null });
  const insertLink = vi.fn<RowWrite>(async () => ({ error: insertError }));
  const updateLink = vi.fn<(row: Row) => unknown>(() => ({
    eq: () => ({ select: () => ({ single: async () => ok({ id: "l1" }) }) }),
  }));
  const rows: Record<string, unknown> = {
    people: person,
    circle_user_links: link,
  };
  const caller = {
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        limit: async () => ok(members),
        maybeSingle: async () => ok(rows[table]),
        insert: insertLink,
        update: updateLink,
      };
      return query;
    },
    rpc: async (name: string) =>
      ok(
        {
          circle_is_org_admin: isAdmin,
          circle_org_enabled: isEnabled,
          get_cell_group_leadership_roster: leaders,
        }[name],
      ),
  };

  const auth = {
    createUser: vi.fn(async ({ email }: { email: string }) =>
      takenEmails.includes(email)
        ? { data: { user: null }, error: { code: "email_exists" } }
        : ok({ user: { id: "u-new" } }),
    ),
    getUserById: vi.fn(async () => ok({ user: { email: loginEmail } })),
    updateUserById: vi.fn(async () => ok({})),
    deleteUser: vi.fn(async () => ok({})),
  };
  const log = vi.fn<RowWrite>(async () => ({ error: null }));
  const admin = { auth: { admin: auth }, from: () => ({ insert: log }) };

  return {
    clients: {
      caller: caller as unknown as SupabaseClient,
      admin: admin as unknown as SupabaseClient,
      callerId: "admin-1",
    },
    auth,
    insertLink,
    updateLink,
    log,
  };
}

const create = { action: "create", personId: "p1" } as const;
const reset = { action: "reset", personId: "p1" } as const;

describe("creating a Circles account", () => {
  it("creates and links a login named after the person", async () => {
    const { clients, auth, insertLink, log } = setup();
    const result = await manageCirclesAccount(clients, create);

    expect(result).toMatchObject({
      loginId: "kevin.buelva",
      alreadyExists: false,
    });
    expect(auth.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "kevin.buelva@members.circles.elgchurch.com",
        password: result.temporaryPassword,
        email_confirm: true,
      }),
    );
    expect(insertLink).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: "u-new",
        organization_id: "o1",
        person_id: "p1",
        login_id: "kevin.buelva",
        must_change_password: true,
        provisioned_by: "admin-1",
      }),
    );
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "account.provision",
        result: "success",
      }),
    );
  });

  it("numbers a name that is already taken", async () => {
    const { clients } = setup({
      takenEmails: [
        "kevin.buelva@members.circles.elgchurch.com",
        "kevin.buelva2@members.circles.elgchurch.com",
      ],
    });
    await expect(manageCirclesAccount(clients, create)).resolves.toMatchObject({
      loginId: "kevin.buelva3",
    });
  });

  it("keeps an existing account and its password", async () => {
    const { clients, auth } = setup({ link: kevinLink });
    await expect(manageCirclesAccount(clients, create)).resolves.toEqual({
      loginId: "kevin.buelva",
      temporaryPassword: null,
      alreadyExists: true,
    });
    expect(auth.createUser).not.toHaveBeenCalled();
  });

  it("accepts an approved leader who has no group", async () => {
    const { clients } = setup({ members: [], leaders: [{ personId: "p1" }] });
    await expect(manageCirclesAccount(clients, create)).resolves.toMatchObject({
      loginId: "kevin.buelva",
    });
  });

  it("removes the login again when linking fails", async () => {
    const { clients, auth, log } = setup({ insertError: new Error("nope") });
    await expect(manageCirclesAccount(clients, create)).rejects.toThrow("nope");
    expect(auth.deleteUser).toHaveBeenCalledWith("u-new");
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({ result: "failed" }),
    );
  });

  it.each<[string, Options, string]>([
    ["non-administrators", { isAdmin: false }, "Only administrators"],
    ["organizations without Circles", { isEnabled: false }, "Only admin"],
    ["unknown people", { person: null }, "not found"],
    [
      "inactive people",
      { person: { ...kevin, status: "Inactive" } },
      "Only active people",
    ],
    ["people without a group", { members: [] }, "cell group first"],
  ])("refuses %s", async (_label, options, message) => {
    const { clients, auth } = setup(options);
    await expect(manageCirclesAccount(clients, create)).rejects.toThrow(
      message,
    );
    expect(auth.createUser).not.toHaveBeenCalled();
  });
});

describe("resetting a Circles password", () => {
  it("sets a temporary password that must be changed", async () => {
    const { clients, auth, updateLink } = setup({ link: kevinLink });
    const result = await manageCirclesAccount(clients, reset);

    expect(result.loginId).toBe("kevin.buelva");
    expect(auth.updateUserById).toHaveBeenCalledWith("u-kevin", {
      password: result.temporaryPassword,
    });
    expect(updateLink).toHaveBeenCalledWith(
      expect.objectContaining({ must_change_password: true }),
    );
  });

  it.each<[string, Options, string]>([
    ["non-administrators", { link: kevinLink, isAdmin: false }, "Only admin"],
    [
      "people who use their own email",
      { link: { ...kevinLink, account_kind: "existing" } },
      "Only accounts with a Member ID",
    ],
    [
      "a link pointing at someone else's login",
      { link: kevinLink, loginEmail: "victim@example.test" },
      "does not match its Member ID",
    ],
  ])("refuses %s", async (_label, options, message) => {
    const { clients, auth } = setup(options);
    await expect(manageCirclesAccount(clients, reset)).rejects.toThrow(message);
    expect(auth.updateUserById).not.toHaveBeenCalled();
  });
});
