import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createPerson, createPersonInHousehold, updatePerson } from "./people";

function clientForVisitor(isVisitor: boolean, error: unknown = null) {
  const query = {
    update: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({
      data: {
        id: "person-1",
        first_name: "Jamie",
        last_name: "Rivera",
        is_visitor: isVisitor,
        membership_type: "Attender",
        evangelism_stage: "First-time Attendee",
      },
      error,
    }),
  };
  return {
    query,
    client: {
      from: vi.fn().mockReturnValue(query),
    } as unknown as SupabaseClient,
  };
}

describe("visitor profile persistence", () => {
  it.each([true, false])(
    "saves and reads the visitor flag as %s",
    async isVisitor => {
      const { client, query } = clientForVisitor(isVisitor);
      const person = await updatePerson(client, "org-1", "person-1", {
        isVisitor,
      });

      expect(query.update).toHaveBeenCalledWith({
        is_visitor: isVisitor,
        updated_at: expect.any(String),
      });
      expect(query.eq).toHaveBeenCalledWith("organization_id", "org-1");
      expect(query.eq).toHaveBeenCalledWith("id", "person-1");
      expect(query.select.mock.calls[0][0]).toContain("is_visitor");
      expect(person.isVisitor).toBe(isVisitor);
      expect(person.membershipType).toBe("Attender");
      expect(person.evangelismStage).toBe("First-time Attendee");
    },
  );

  it("leaves the visitor flag unchanged when editing another field", async () => {
    const { client, query } = clientForVisitor(true);
    await updatePerson(client, "org-1", "person-1", { phone: "123" });
    expect(query.update.mock.calls[0][0]).not.toHaveProperty("is_visitor");
  });

  it("reports a failed save", async () => {
    const error = { message: "Update denied" };
    const { client } = clientForVisitor(false, error);
    await expect(
      updatePerson(client, "org-1", "person-1", { isVisitor: true }),
    ).rejects.toEqual(error);
  });
});

describe("201 file and church work persistence", () => {
  it.each([
    [false, false, "Attender"],
    [false, true, "Volunteer Worker"],
    [true, false, "Member"],
    [true, true, "Worker"],
  ] as const)(
    "round-trips %s/%s as %s",
    async (has201File, isWorkingInChurch, membershipType) => {
      const { client, query } = clientForVisitor(false);
      query.single.mockResolvedValue({
        data: {
          id: "person-1",
          first_name: "Jamie",
          last_name: "Rivera",
          is_visitor: false,
          membership_type: membershipType,
          has_201_file: has201File,
          is_working_in_church: isWorkingInChurch,
        },
        error: null,
      });
      const person = await updatePerson(client, "org-1", "person-1", {
        has201File,
        isWorkingInChurch,
      });
      expect(query.update).toHaveBeenCalledWith(
        expect.objectContaining({
          has_201_file: has201File,
          is_working_in_church: isWorkingInChurch,
        }),
      );
      expect(person).toMatchObject({
        has201File,
        isWorkingInChurch,
        membershipType,
      });
    },
  );

  it.each([createPerson, createPersonInHousehold])(
    "derives a new worker from both fields on create",
    async create => {
      const query = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: {
            id: "new-person",
            first_name: "Jamie",
            last_name: "Rivera",
            membership_type: "Worker",
            has_201_file: true,
            is_working_in_church: true,
          },
          error: null,
        }),
      };
      const client = {
        from: vi.fn().mockReturnValue(query),
      } as unknown as SupabaseClient;
      const person = await create(client, "org-1", {
        firstName: "Jamie",
        lastName: "Rivera",
        membershipType: "Attender",
        has201File: true,
        isWorkingInChurch: true,
        householdId: "household-1",
      });
      expect(query.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          membership_type: "Worker",
          has_201_file: true,
          is_working_in_church: true,
          evangelism_stage: "Worker",
        }),
      );
      expect(person).toMatchObject({
        membershipType: "Worker",
        has201File: true,
        isWorkingInChurch: true,
      });
    },
  );
});
