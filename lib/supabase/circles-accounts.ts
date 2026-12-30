import type { SupabaseClient } from "@supabase/supabase-js";

export type CirclesAccount = {
  id: string;
  personId: string;
  status: "active" | "inactive";
  /** "generated" signs in with a username, "existing" with their own email. */
  kind: "generated" | "existing";
  loginId: string | null;
  mustChangePassword: boolean;
  createdAt: string;
};

export type CirclesAccountRequest = {
  action: "create" | "reset";
  personId: string;
};

export type CirclesAccountResult = {
  loginId: string | null;
  /** Returned once by the server and never stored. */
  temporaryPassword: string | null;
  alreadyExists: boolean;
};

export function getCirclesUrl() {
  return (
    process.env.NEXT_PUBLIC_CIRCLES_URL || "https://circles.elgchurch.com"
  ).replace(/\/+$/, "");
}

type DbCirclesAccount = {
  id: string;
  person_id: string;
  status: CirclesAccount["status"];
  account_kind: CirclesAccount["kind"];
  login_id: string | null;
  must_change_password: boolean;
  created_at: string;
};

export async function fetchCirclesAccounts(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<CirclesAccount[]> {
  const { data, error } = await supabase
    .from("circle_user_links")
    .select(
      "id, person_id, status, account_kind, login_id, must_change_password, created_at",
    )
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as DbCirclesAccount[]).map(row => ({
    id: row.id,
    personId: row.person_id,
    status: row.status,
    kind: row.account_kind,
    loginId: row.login_id,
    mustChangePassword: row.must_change_password,
    createdAt: row.created_at,
  }));
}

export async function setCirclesAccountStatus(
  supabase: SupabaseClient,
  organizationId: string,
  accountId: string,
  status: CirclesAccount["status"],
): Promise<void> {
  const { error } = await supabase
    .from("circle_user_links")
    .update({ status })
    .eq("id", accountId)
    .eq("organization_id", organizationId)
    .select("id")
    .single();

  if (error) throw error;
}

export function formatCirclesCredentials(
  loginId: string,
  temporaryPassword: string,
  circlesUrl: string,
) {
  return [
    // The Circles sign-in form calls this field "Email or Member ID".
    `Circles username (enter under "Email or Member ID"): ${loginId}`,
    `Temporary password: ${temporaryPassword}`,
    `Sign in: ${circlesUrl}/sign-in`,
  ].join("\n");
}
