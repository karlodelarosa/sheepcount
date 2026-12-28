import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  createWorkMinistry,
  updateWorkMinistry,
  updateWorkMinistryTeamRole,
  updateWorkMinistryTeam,
} from "./work-ministries";

function database(row: Record<string, unknown>, error: unknown = null) {
  let payload: Record<string, unknown> = {};
  const query = {
    insert: vi.fn((value: Record<string, unknown>) => {
      payload = value;
      return query;
    }),
    update: vi.fn((value: Record<string, unknown>) => {
      payload = value;
      return query;
    }),
    eq: vi.fn(() => query),
    select: vi.fn(() => query),
    single: vi.fn(async () => ({ data: { ...row, ...payload }, error })),
  };
  return { client: { from: () => query } as unknown as SupabaseClient, query };
}

describe("work ministry edits", () => {
  it("updates a ministry's trimmed name and description while preserving its head", async () => {
    const { client } = database({
      id: "m",
      head_person_id: "p",
      color: "purple",
    });
    const result = await updateWorkMinistry(client, "m", {
      name: "  Worship  ",
      description: "  Music  ",
    });
    expect(result).toMatchObject({
      name: "Worship",
      description: "Music",
      headPersonId: "p",
    });
  });
  it("rejects blank ministry names before saving", async () => {
    const { client, query } = database({});
    await expect(
      createWorkMinistry(client, "org", { name: "  " }),
    ).rejects.toThrow("Name is required");
    expect(query.insert).not.toHaveBeenCalled();
  });
  it("maps setting and clearing a team head", async () => {
    const { client } = database({
      id: "t",
      work_ministry_id: "m",
      name: "Music",
    });
    expect(
      await updateWorkMinistryTeam(client, "t", { headPersonId: "p" }),
    ).toMatchObject({ headPersonId: "p" });
    expect(
      await updateWorkMinistryTeam(client, "t", { headPersonId: null }),
    ).toMatchObject({ headPersonId: null });
  });
  it("edits a role's name and optional description", async () => {
    const { client } = database({
      id: "r",
      work_ministry_team_id: "t",
      sort_order: 0,
    });
    expect(
      await updateWorkMinistryTeamRole(client, "r", {
        name: "  Guitar  ",
        description: "  Acoustic and electric  ",
      }),
    ).toEqual({
      id: "r",
      teamId: "t",
      name: "Guitar",
      description: "Acoustic and electric",
      sortOrder: 0,
    });
  });
  it("propagates save failures so the editor can retain its draft", async () => {
    const { client } = database({}, new Error("Duplicate name"));
    await expect(
      updateWorkMinistry(client, "m", { name: "Worship" }),
    ).rejects.toThrow("Duplicate name");
  });
});
