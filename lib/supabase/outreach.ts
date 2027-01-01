import type { SupabaseClient } from "@supabase/supabase-js";

export type OutreachCampaign = {
  id: string;
  name: string;
  location: string;
  targetCount: number;
  startsOn: string;
  endsOn: string;
};

export type OutreachContact = {
  id: string;
  personId: string | null;
  firstName: string;
  lastName: string;
  name: string;
  phone: string;
  email: string;
  socialContact: string;
  place: string;
  wantsFollowUp: boolean;
};

export type OutreachEncounter = {
  id: string;
  contactId: string;
  campaignId: string | null;
  metByPersonId: string | null;
  metOn: string;
  notes: string;
};

export type OutreachData = {
  campaigns: OutreachCampaign[];
  contacts: OutreachContact[];
  encounters: OutreachEncounter[];
};

export type OutreachMatchReason = "phone" | "email" | "social" | "name";

export type OutreachMatch = {
  contactId: string | null;
  personId: string | null;
  name: string;
  phone: string;
  place: string;
  reasons: OutreachMatchReason[];
};

export type OutreachContactInput = Pick<
  OutreachContact,
  | "firstName"
  | "lastName"
  | "phone"
  | "email"
  | "socialContact"
  | "place"
  | "wantsFollowUp"
>;

export type OutreachEncounterInput = Omit<
  OutreachEncounter,
  "id" | "contactId"
>;

/** How a possible duplicate was resolved by the person entering it. */
export type OutreachResolution = {
  contactId?: string | null;
  personId?: string | null;
  allowDuplicate?: boolean;
};

export type RecordOutreachInput = {
  contact?: OutreachContactInput;
  encounter: OutreachEncounterInput;
  resolution?: OutreachResolution;
};

/** Either saved, or held back because these records may be the same person. */
export type OutreachSaveResult =
  | { status: "saved" }
  | { status: "duplicate"; matches: OutreachMatch[] };

export type OutreachCampaignInput = Omit<OutreachCampaign, "id">;

type Row = Record<string, unknown>;

const PAGE_SIZE = 1000;

/** Reads every row: the API returns at most 1,000 per request. */
async function fetchAll(
  supabase: SupabaseClient,
  table: string,
  organizationId: string,
  orderBy: string,
): Promise<Row[]> {
  const rows: Row[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("organization_id", organizationId)
      .order(orderBy, { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (data.length < PAGE_SIZE) return rows;
  }
}

export async function fetchOutreach(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<OutreachData> {
  const [campaigns, contacts, encounters] = await Promise.all([
    fetchAll(supabase, "outreach_campaigns", organizationId, "starts_on"),
    fetchAll(supabase, "outreach_contacts", organizationId, "created_at"),
    fetchAll(supabase, "outreach_encounters", organizationId, "met_on"),
  ]);

  return {
    campaigns: campaigns.map(row => ({
      id: row.id as string,
      name: row.name as string,
      location: row.location as string,
      targetCount: row.target_count as number,
      startsOn: row.starts_on as string,
      endsOn: (row.ends_on as string | null) ?? "",
    })),
    contacts: contacts.map(row => ({
      id: row.id as string,
      personId: row.person_id as string | null,
      firstName: row.first_name as string,
      lastName: row.last_name as string,
      name: `${row.first_name} ${row.last_name}`.trim(),
      phone: row.phone as string,
      email: row.email as string,
      socialContact: row.social_contact as string,
      place: row.place as string,
      wantsFollowUp: row.wants_follow_up as boolean,
    })),
    encounters: encounters.map(row => ({
      id: row.id as string,
      contactId: row.contact_id as string,
      campaignId: row.campaign_id as string | null,
      metByPersonId: row.met_by_person_id as string | null,
      metOn: row.met_on as string,
      notes: row.notes as string,
    })),
  };
}

type DbMatch = {
  contact_id: string | null;
  person_id: string | null;
  name: string;
  phone: string;
  place: string;
  reasons: OutreachMatchReason[];
};

function toMatch(row: DbMatch): OutreachMatch {
  return {
    contactId: row.contact_id,
    personId: row.person_id,
    name: row.name,
    phone: row.phone,
    place: row.place,
    reasons: row.reasons,
  };
}

function toSaveResult(data: unknown): OutreachSaveResult {
  const result = data as { status: string; matches?: DbMatch[] };
  return result.status === "duplicate"
    ? { status: "duplicate", matches: (result.matches ?? []).map(toMatch) }
    : { status: "saved" };
}

export async function recordOutreach(
  supabase: SupabaseClient,
  organizationId: string,
  { contact, encounter, resolution }: RecordOutreachInput,
): Promise<OutreachSaveResult> {
  const { data, error } = await supabase.rpc("record_outreach_encounter", {
    p_organization_id: organizationId,
    p_contact_id: resolution?.contactId ?? null,
    p_person_id: resolution?.personId ?? null,
    p_first_name: contact?.firstName ?? "",
    p_last_name: contact?.lastName ?? "",
    p_phone: contact?.phone ?? "",
    p_email: contact?.email ?? "",
    p_social_contact: contact?.socialContact ?? "",
    p_place: contact?.place ?? "",
    p_wants_follow_up: contact?.wantsFollowUp ?? false,
    p_campaign_id: encounter.campaignId,
    p_met_by_person_id: encounter.metByPersonId,
    p_met_on: encounter.metOn,
    p_notes: encounter.notes,
    p_allow_duplicate: resolution?.allowDuplicate ?? false,
  });
  if (error) throw error;
  return toSaveResult(data);
}

export async function updateOutreachContact(
  supabase: SupabaseClient,
  contactId: string,
  input: OutreachContactInput,
): Promise<void> {
  const { error } = await supabase
    .from("outreach_contacts")
    .update({
      first_name: input.firstName.trim(),
      last_name: input.lastName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      social_contact: input.socialContact.trim(),
      place: input.place.trim(),
      wants_follow_up: input.wantsFollowUp,
      updated_at: new Date().toISOString(),
    })
    .eq("id", contactId)
    .select("id")
    .single();
  if (error) throw error;
}

export async function findOutreachMatches(
  supabase: SupabaseClient,
  organizationId: string,
  contactId: string,
  input: OutreachContactInput,
): Promise<OutreachMatch[]> {
  const { data, error } = await supabase.rpc("find_outreach_matches", {
    p_organization_id: organizationId,
    p_first_name: input.firstName,
    p_last_name: input.lastName,
    p_phone: input.phone,
    p_email: input.email,
    p_social_contact: input.socialContact,
    p_place: input.place,
    p_exclude_contact_id: contactId,
  });
  if (error) throw error;
  return (data as DbMatch[]).map(toMatch);
}

export async function moveOutreachContactToPeople(
  supabase: SupabaseClient,
  contactId: string,
  resolution: Pick<OutreachResolution, "personId" | "allowDuplicate"> = {},
): Promise<OutreachSaveResult> {
  const { data, error } = await supabase.rpc(
    "move_outreach_contact_to_people",
    {
      p_contact_id: contactId,
      p_person_id: resolution.personId ?? null,
      p_allow_duplicate: resolution.allowDuplicate ?? false,
    },
  );
  if (error) throw error;
  return toSaveResult(data);
}

export async function mergeOutreachContacts(
  supabase: SupabaseClient,
  keepId: string,
  removeId: string,
): Promise<void> {
  const { error } = await supabase.rpc("merge_outreach_contacts", {
    p_keep_id: keepId,
    p_remove_id: removeId,
  });
  if (error) throw error;
}

export async function deleteOutreachContact(
  supabase: SupabaseClient,
  contactId: string,
): Promise<void> {
  const { error } = await supabase
    .from("outreach_contacts")
    .delete()
    .eq("id", contactId)
    .select("id")
    .single();
  if (error) throw error;
}

export async function saveOutreachCampaign(
  supabase: SupabaseClient,
  organizationId: string,
  input: OutreachCampaignInput,
  campaignId?: string,
): Promise<void> {
  const values = {
    name: input.name.trim(),
    location: input.location.trim(),
    target_count: input.targetCount,
    starts_on: input.startsOn,
    ends_on: input.endsOn || null,
    updated_at: new Date().toISOString(),
  };
  const query = campaignId
    ? supabase.from("outreach_campaigns").update(values).eq("id", campaignId)
    : supabase
        .from("outreach_campaigns")
        .insert({ ...values, organization_id: organizationId });
  const { error } = await query.select("id").single();
  if (error) throw error;
}
