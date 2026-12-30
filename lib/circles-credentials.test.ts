import { describe, expect, it } from "vitest";

import { memberIdBase, randomPassword } from "./circles-credentials";

describe("memberIdBase", () => {
  it.each([
    ["Kevin", "Buelva", "kevin.buelva"],
    ["Maria", "Dela Cruz", "maria.delacruz"],
    ["John Karlo", "Dela Rosa", "john.delarosa"],
    ["  José-Luis ", " Peña-O'Neil ", "joseluis.penaoneil"],
    ["Kevin", "", "kevin"],
    ["王", "Santos", "santos"],
    ["小明", "王", "member"],
  ])("turns %s %s into %s", (first, last, expected) => {
    expect(memberIdBase(first, last)).toBe(expected);
  });

  it("stays within the email local-part limit", () => {
    const id = `${memberIdBase("a".repeat(80), "b".repeat(80))}99`;
    expect(id.length).toBeLessThanOrEqual(64);
  });
});

describe("randomPassword", () => {
  it("always mixes character types and does not repeat", () => {
    const passwords = Array.from({ length: 200 }, randomPassword);
    for (const password of passwords) {
      expect(password).toMatch(
        /^(?=.*[A-Z])(?=.*[a-z])(?=.*[2-9])(?=.*[!@#$%]).{16}$/,
      );
    }
    expect(new Set(passwords).size).toBe(200);
  });
});
