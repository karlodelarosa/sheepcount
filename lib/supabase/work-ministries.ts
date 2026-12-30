import type { SupabaseClient } from "@supabase/supabase-js";

export type WorkMinistry = {
  id: string;
  name: string;
  description: string;
  color: string;
  sortOrder: number;
  isDefault: boolean;
  headPersonId: string | null;
};

export type WorkMinistryTeam = {
  id: string;
  headPersonId: string | null;
  ministryId: string;
  name: string;
  description: string;
  sortOrder: number;
};

export type WorkMinistryTeamRole = {
  id: string;
  description: string;
  teamId: string;
  name: string;
  sortOrder: number;
};

export type WorkMinistryMember = {
  id: string;
  ministryId: string;
  personId: string;
  teamId: string | null;
  role: string;
  serviceRole: string;
  assignedDate: string;
  /** Signed ministry member through this date; null when no signing is recorded. */
  memberUntil: string | null;
  signedOn: string | null;
  notRenewed: boolean;
  /** Helps whenever they are free; no membership form is expected. */
  servesWhenFree: boolean;
};

type DbWorkMinistry = {
  id: string;
  name: string;
  description: string;
  color: string;
  sort_order: number;
  is_default: boolean;
  head_person_id: string | null;
};

type DbWorkMinistryTeam = {
  id: string;
  head_person_id: string | null;
  work_ministry_id: string;
  name: string;
  description: string;
  sort_order: number;
};

type DbWorkMinistryTeamRole = {
  id: string;
  description: string;
  work_ministry_team_id: string;
  name: string;
  sort_order: number;
};

type DbWorkMinistryMember = {
  id: string;
  work_ministry_id: string;
  person_id: string;
  team_id: string | null;
  role: string;
  service_role: string;
  assigned_date: string;
  member_until: string | null;
  signed_on: string | null;
  not_renewed: boolean;
  serves_when_free: boolean;
};

function toWorkMinistry(row: DbWorkMinistry): WorkMinistry {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    color: row.color,
    sortOrder: row.sort_order,
    isDefault: row.is_default,
    headPersonId: row.head_person_id,
  };
}

function toWorkMinistryTeam(row: DbWorkMinistryTeam): WorkMinistryTeam {
  return {
    id: row.id,
    ministryId: row.work_ministry_id,
    headPersonId: row.head_person_id,
    name: row.name,
    description: row.description,
    sortOrder: row.sort_order,
  };
}

function toWorkMinistryTeamRole(
  row: DbWorkMinistryTeamRole,
): WorkMinistryTeamRole {
  return {
    id: row.id,
    teamId: row.work_ministry_team_id,
    description: row.description,
    name: row.name,
    sortOrder: row.sort_order,
  };
}

function toWorkMinistryMember(row: DbWorkMinistryMember): WorkMinistryMember {
  return {
    id: row.id,
    ministryId: row.work_ministry_id,
    personId: row.person_id,
    teamId: row.team_id,
    role: row.role,
    serviceRole: row.service_role,
    assignedDate: row.assigned_date,
    memberUntil: row.member_until,
    signedOn: row.signed_on,
    notRenewed: row.not_renewed,
    servesWhenFree: row.serves_when_free,
  };
}

export async function ensureDefaultWorkMinistries(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<void> {
  const { error } = await supabase.rpc("seed_default_work_ministries", {
    org_id: organizationId,
  });
  if (error) throw error;
}

export async function fetchWorkMinistries(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<WorkMinistry[]> {
  await ensureDefaultWorkMinistries(supabase, organizationId);

  const { data, error } = await supabase
    .from("work_ministries")
    .select(
      "id, name, description, color, sort_order, is_default, head_person_id",
    )
    .eq("organization_id", organizationId)
    .order("sort_order")
    .order("name");

  if (error) throw error;
  return (data as DbWorkMinistry[]).map(toWorkMinistry);
}

export async function fetchWorkMinistryTeams(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<WorkMinistryTeam[]> {
  const { data, error } = await supabase
    .from("work_ministry_teams")
    .select(
      "id, work_ministry_id, name, description, head_person_id, sort_order, work_ministries!inner(organization_id)",
    )
    .eq("work_ministries.organization_id", organizationId)
    .order("sort_order")
    .order("name");

  if (error) throw error;
  return (data as DbWorkMinistryTeam[]).map(toWorkMinistryTeam);
}

export async function fetchWorkMinistryTeamRoles(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<WorkMinistryTeamRole[]> {
  const { data, error } = await supabase
    .from("work_ministry_team_roles")
    .select(
      "id, work_ministry_team_id, name, description, sort_order, work_ministry_teams!inner(work_ministries!inner(organization_id))",
    )
    .eq("work_ministry_teams.work_ministries.organization_id", organizationId)
    .order("sort_order")
    .order("name");

  if (error) throw error;
  return (data as DbWorkMinistryTeamRole[]).map(toWorkMinistryTeamRole);
}

export async function fetchWorkMinistryMembers(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<WorkMinistryMember[]> {
  const { data, error } = await supabase
    .from("work_ministry_members")
    .select(
      "id, work_ministry_id, person_id, team_id, role, service_role, assigned_date, member_until, signed_on, not_renewed, serves_when_free, work_ministries!inner(organization_id)",
    )
    .eq("work_ministries.organization_id", organizationId);

  if (error) throw error;
  return (data as DbWorkMinistryMember[]).map(toWorkMinistryMember);
}

function requiredName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) throw new Error("Name is required");
  return trimmed;
}

export type UpdateWorkMinistryInput = {
  name?: string;
  description?: string;
  headPersonId?: string | null;
};

export type CreateWorkMinistryInput = {
  name: string;
  description?: string;
  color?: string;
  sortOrder?: number;
};

export type CreateWorkMinistryTeamInput = {
  name: string;
  headPersonId?: string | null;
  description?: string;
  sortOrder?: number;
};

export async function createWorkMinistry(
  supabase: SupabaseClient,
  organizationId: string,
  input: CreateWorkMinistryInput,
): Promise<WorkMinistry> {
  const { data, error } = await supabase
    .from("work_ministries")
    .insert({
      organization_id: organizationId,
      name: requiredName(input.name),
      description: input.description?.trim() ?? "",
      color: input.color ?? "purple",
      sort_order: input.sortOrder ?? 0,
    })
    .select(
      "id, name, description, color, sort_order, is_default, head_person_id",
    )
    .single();

  if (error) throw error;
  return toWorkMinistry(data as DbWorkMinistry);
}

export async function deleteWorkMinistry(
  supabase: SupabaseClient,
  ministryId: string,
): Promise<void> {
  // Deleting cascades to teams and members, so check the database rather than
  // trusting a page that may have been open since before they were added.
  const [members, teams] = await Promise.all(
    ["work_ministry_members", "work_ministry_teams"].map(table =>
      supabase
        .from(table)
        .select("id")
        .eq("work_ministry_id", ministryId)
        .limit(1),
    ),
  );
  if (members.error) throw members.error;
  if (teams.error) throw teams.error;
  const notEmpty =
    "Only empty ministries can be deleted. Remove the ministry head, members, and teams first.";
  if (members.data.length || teams.data.length) throw new Error(notEmpty);

  const { data, error } = await supabase
    .from("work_ministries")
    .delete()
    .eq("id", ministryId)
    .is("head_person_id", null)
    .select("id");

  // Worker onboarding candidates hold a restricting reference to their ministry.
  if (error?.code === "23503")
    throw new Error("This ministry is still used by worker onboarding.");
  if (error) throw error;
  if (!data.length) throw new Error(notEmpty);
}

export async function updateWorkMinistry(
  supabase: SupabaseClient,
  ministryId: string,
  input: UpdateWorkMinistryInput,
): Promise<WorkMinistry> {
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.name !== undefined) updates.name = requiredName(input.name);
  if (input.description !== undefined)
    updates.description = input.description.trim();
  if (input.headPersonId !== undefined) {
    updates.head_person_id = input.headPersonId;
  }

  const { data, error } = await supabase
    .from("work_ministries")
    .update(updates)
    .eq("id", ministryId)
    .select(
      "id, name, description, color, sort_order, is_default, head_person_id",
    )
    .single();

  if (error) throw error;
  return toWorkMinistry(data as DbWorkMinistry);
}

export async function createWorkMinistryTeam(
  supabase: SupabaseClient,
  ministryId: string,
  input: CreateWorkMinistryTeamInput,
): Promise<WorkMinistryTeam> {
  const { data, error } = await supabase
    .from("work_ministry_teams")
    .insert({
      work_ministry_id: ministryId,
      head_person_id: input.headPersonId ?? null,
      name: requiredName(input.name),
      description: input.description?.trim() ?? "",
      sort_order: input.sortOrder ?? 0,
    })
    .select(
      "id, work_ministry_id, name, description, head_person_id, sort_order",
    )
    .single();

  if (error) throw error;
  return toWorkMinistryTeam(data as DbWorkMinistryTeam);
}

export async function updateWorkMinistryTeam(
  supabase: SupabaseClient,
  teamId: string,
  input: Partial<CreateWorkMinistryTeamInput>,
): Promise<WorkMinistryTeam> {
  const updates: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };
  if (input.name !== undefined) updates.name = requiredName(input.name);
  if (input.headPersonId !== undefined)
    updates.head_person_id = input.headPersonId;
  if (input.description !== undefined)
    updates.description = input.description.trim();
  if (input.sortOrder !== undefined) updates.sort_order = input.sortOrder;

  const { data, error } = await supabase
    .from("work_ministry_teams")
    .update(updates)
    .eq("id", teamId)
    .select(
      "id, work_ministry_id, name, description, head_person_id, sort_order",
    )
    .single();

  if (error) throw error;
  return toWorkMinistryTeam(data as DbWorkMinistryTeam);
}

export async function deleteWorkMinistryTeam(
  supabase: SupabaseClient,
  teamId: string,
): Promise<void> {
  const { error } = await supabase
    .from("work_ministry_teams")
    .delete()
    .eq("id", teamId);

  if (error) throw error;
}

export async function addWorkMinistryTeamRole(
  supabase: SupabaseClient,
  teamId: string,
  name: string,
  sortOrder = 0,
  description = "",
): Promise<WorkMinistryTeamRole> {
  const { data, error } = await supabase
    .from("work_ministry_team_roles")
    .insert({
      work_ministry_team_id: teamId,
      name: requiredName(name),
      description: description.trim(),
      sort_order: sortOrder,
    })
    .select("id, work_ministry_team_id, name, description, sort_order")
    .single();

  if (error) throw error;
  return toWorkMinistryTeamRole(data as DbWorkMinistryTeamRole);
}

export type UpdateWorkMinistryTeamRoleInput = {
  name: string;
  description: string;
};

export async function updateWorkMinistryTeamRole(
  supabase: SupabaseClient,
  roleId: string,
  input: UpdateWorkMinistryTeamRoleInput,
): Promise<WorkMinistryTeamRole> {
  // The database trigger synchronizes member labels in this same transaction.
  const { data, error } = await supabase
    .from("work_ministry_team_roles")
    .update({
      name: requiredName(input.name),
      description: input.description.trim(),
    })
    .eq("id", roleId)
    .select("id, work_ministry_team_id, name, description, sort_order")
    .single();
  if (error) throw error;
  return toWorkMinistryTeamRole(data as DbWorkMinistryTeamRole);
}

export async function removeWorkMinistryTeamRole(
  supabase: SupabaseClient,
  roleId: string,
): Promise<void> {
  const { error } = await supabase
    .from("work_ministry_team_roles")
    .delete()
    .eq("id", roleId);

  if (error) throw error;
}

export type AddWorkMinistryMemberInput = {
  ministryId: string;
  personId: string;
  role: string;
  teamId?: string | null;
  serviceRole?: string;
};

export async function addWorkMinistryMember(
  supabase: SupabaseClient,
  ministryId: string,
  personId: string,
  role: string,
  options?: { teamId?: string | null; serviceRole?: string },
): Promise<WorkMinistryMember> {
  const { data, error } = await supabase
    .from("work_ministry_members")
    .insert({
      work_ministry_id: ministryId,
      person_id: personId,
      role,
      team_id: options?.teamId ?? null,
      service_role: options?.serviceRole?.trim() ?? "",
    })
    .select(
      "id, work_ministry_id, person_id, team_id, role, service_role, assigned_date, member_until, signed_on, not_renewed, serves_when_free",
    )
    .single();

  if (error) throw error;
  return toWorkMinistryMember(data as DbWorkMinistryMember);
}

export async function updateWorkMinistryMember(
  supabase: SupabaseClient,
  membershipId: string,
  updates: {
    role?: string;
    teamId?: string | null;
    serviceRole?: string;
  },
): Promise<WorkMinistryMember> {
  const payload: Record<string, unknown> = {};
  if (updates.role !== undefined) payload.role = updates.role;
  if (updates.teamId !== undefined) payload.team_id = updates.teamId;
  if (updates.serviceRole !== undefined)
    payload.service_role = updates.serviceRole.trim();

  const { data, error } = await supabase
    .from("work_ministry_members")
    .update(payload)
    .eq("id", membershipId)
    .select(
      "id, work_ministry_id, person_id, team_id, role, service_role, assigned_date, member_until, signed_on, not_renewed, serves_when_free",
    )
    .single();

  if (error) throw error;
  return toWorkMinistryMember(data as DbWorkMinistryMember);
}

export async function updateMinistrySigning(
  supabase: SupabaseClient,
  membershipIds: string[],
  signing: Pick<
    WorkMinistryMember,
    "memberUntil" | "signedOn" | "notRenewed" | "servesWhenFree"
  >,
): Promise<void> {
  const { data, error } = await supabase
    .from("work_ministry_members")
    .update({
      member_until: signing.memberUntil,
      signed_on: signing.signedOn,
      not_renewed: signing.notRenewed,
      serves_when_free: signing.servesWhenFree,
    })
    .in("id", membershipIds)
    .select("id");

  if (error) throw error;
  if (data.length !== membershipIds.length)
    throw new Error("Some people could not be updated. Refresh and try again.");
}

export async function removeWorkMinistryMember(
  supabase: SupabaseClient,
  membershipId: string,
): Promise<void> {
  const { error } = await supabase
    .from("work_ministry_members")
    .delete()
    .eq("id", membershipId);

  if (error) throw error;
}
