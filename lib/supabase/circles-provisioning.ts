import type { SupabaseClient } from "@supabase/supabase-js";
import { memberIdBase, randomPassword } from "@/lib/circles-credentials";
import type {
  CirclesAccountRequest,
  CirclesAccountResult,
} from "@/lib/supabase/circles-accounts";

/** Circles signs Member IDs in with this hidden email domain. */
const MEMBER_LOGIN_DOMAIN = "members.circles.elgchurch.com";
const MAX_ID_ATTEMPTS = 99;

/** An error whose message is safe to show to the administrator. */
export class CirclesAccountError extends Error {}

type Person = {
  id: string;
  organization_id: string;
  first_name: string;
  last_name: string;
  status: string;
};

type Clients = {
  /** The signed-in administrator, limited by row level security. */
  caller: SupabaseClient;
  /** Secret-key client, used only for logins and the security log. */
  admin: SupabaseClient;
  callerId: string;
};

const loginEmail = (loginId: string) => `${loginId}@${MEMBER_LOGIN_DOMAIN}`;

async function rpcIsTrue(
  caller: SupabaseClient,
  name: string,
  organizationId: string,
) {
  const { data, error } = await caller.rpc(name, {
    p_organization_id: organizationId,
  });
  if (error) throw error;
  return data === true;
}

async function hasCirclesPlacement(caller: SupabaseClient, person: Person) {
  const membership = await caller
    .from("cell_group_members")
    .select("id")
    .eq("person_id", person.id)
    .limit(1);
  if (membership.error) throw membership.error;
  if (membership.data.length > 0) return true;

  const roster = await caller.rpc("get_cell_group_leadership_roster", {
    p_organization_id: person.organization_id,
  });
  if (roster.error) throw roster.error;
  return (roster.data as { personId: string }[]).some(
    leader => leader.personId === person.id,
  );
}

/** Tries kevin.buelva, then kevin.buelva2, and so on until one is free. */
async function createLogin(
  admin: SupabaseClient,
  person: Person,
  password: string,
) {
  const base = memberIdBase(person.first_name, person.last_name);
  for (let attempt = 1; attempt <= MAX_ID_ATTEMPTS; attempt++) {
    const loginId = attempt === 1 ? base : `${base}${attempt}`;
    const { data, error } = await admin.auth.admin.createUser({
      email: loginEmail(loginId),
      password,
      email_confirm: true,
      user_metadata: {
        first_name: person.first_name,
        last_name: person.last_name,
        circles_member_id: loginId,
      },
      app_metadata: { account_scope: "circles" },
    });
    if (!error) return { loginId, userId: data.user.id };
    if (error.code !== "email_exists") throw error;
  }
  throw new CirclesAccountError("A unique Member ID could not be generated.");
}

async function createAccount(
  { caller, admin, callerId }: Clients,
  person: Person,
): Promise<CirclesAccountResult> {
  const existing = await caller
    .from("circle_user_links")
    .select("login_id")
    .eq("organization_id", person.organization_id)
    .eq("person_id", person.id)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (existing.data) {
    return {
      loginId: existing.data.login_id,
      temporaryPassword: null,
      alreadyExists: true,
    };
  }

  if (person.status !== "Active") {
    throw new CirclesAccountError("Only active people can receive an account.");
  }
  if (!(await hasCirclesPlacement(caller, person))) {
    throw new CirclesAccountError("Add this person to a cell group first.");
  }

  const temporaryPassword = randomPassword();
  const { loginId, userId } = await createLogin(
    admin,
    person,
    temporaryPassword,
  );
  const link = await caller.from("circle_user_links").insert({
    user_id: userId,
    organization_id: person.organization_id,
    person_id: person.id,
    status: "active",
    account_kind: "generated",
    login_id: loginId,
    must_change_password: true,
    provisioned_by: callerId,
    last_password_reset_at: new Date().toISOString(),
  });
  if (link.error) {
    // A login nobody is linked to would only block its Member ID.
    await admin.auth.admin.deleteUser(userId);
    throw link.error;
  }
  return { loginId, temporaryPassword, alreadyExists: false };
}

async function resetPassword(
  { caller, admin }: Clients,
  person: Person,
): Promise<CirclesAccountResult> {
  const link = await caller
    .from("circle_user_links")
    .select("id, user_id, account_kind, login_id")
    .eq("organization_id", person.organization_id)
    .eq("person_id", person.id)
    .maybeSingle();
  if (link.error) throw link.error;
  if (link.data?.account_kind !== "generated" || !link.data.login_id) {
    throw new CirclesAccountError(
      "Only accounts with a Member ID can be reset here.",
    );
  }

  // Administrators can edit links, so confirm this one really points at its own
  // Circles login before changing a password with the secret key.
  const login = await admin.auth.admin.getUserById(link.data.user_id);
  if (login.error) throw login.error;
  if (login.data.user.email !== loginEmail(link.data.login_id)) {
    throw new CirclesAccountError(
      "This account does not match its Member ID, so it was not reset.",
    );
  }

  const temporaryPassword = randomPassword();
  const updated = await admin.auth.admin.updateUserById(link.data.user_id, {
    password: temporaryPassword,
  });
  if (updated.error) throw updated.error;
  const flagged = await caller
    .from("circle_user_links")
    .update({
      must_change_password: true,
      last_password_reset_at: new Date().toISOString(),
    })
    .eq("id", link.data.id)
    .select("id")
    .single();
  if (flagged.error) throw flagged.error;
  return {
    loginId: link.data.login_id,
    temporaryPassword,
    alreadyExists: false,
  };
}

export async function manageCirclesAccount(
  clients: Clients,
  { action, personId }: CirclesAccountRequest,
): Promise<CirclesAccountResult> {
  const { caller, admin, callerId } = clients;
  const { data: person, error } = await caller
    .from("people")
    .select("id, organization_id, first_name, last_name, status")
    .eq("id", personId)
    .maybeSingle<Person>();
  if (error) throw error;
  if (!person) throw new CirclesAccountError("This person was not found.");

  const log = async (result: "success" | "denied" | "failed") => {
    const { error: logError } = await admin
      .from("circle_security_audit_events")
      .insert({
        organization_id: person.organization_id,
        actor_user_id: callerId,
        action: action === "create" ? "account.provision" : "account.reset",
        target_type: "person",
        target_id: person.id,
        result,
        request_id: crypto.randomUUID(),
        metadata: { source: "sheepcount" },
      });
    if (logError) console.error("Circles security log failed:", logError);
  };

  const [isAdmin, isEnabled] = await Promise.all([
    rpcIsTrue(caller, "circle_is_org_admin", person.organization_id),
    rpcIsTrue(caller, "circle_org_enabled", person.organization_id),
  ]);
  if (!isAdmin || !isEnabled) {
    await log("denied");
    throw new CirclesAccountError(
      "Only administrators of an active organization with Circles can do this.",
    );
  }

  try {
    const result = await (action === "create"
      ? createAccount(clients, person)
      : resetPassword(clients, person));
    await log("success");
    return result;
  } catch (cause) {
    await log("failed");
    throw cause;
  }
}
