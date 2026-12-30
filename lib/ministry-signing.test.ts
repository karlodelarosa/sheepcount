import { describe, expect, it } from "vitest";
import {
  countSigned,
  createSigning,
  formatSigningDate,
  getMinistrySigningStatus,
  getSigningUntil,
  type MinistrySigning,
} from "./ministry-signing";

const signing = (values: Partial<MinistrySigning> = {}): MinistrySigning => ({
  memberUntil: null,
  signedOn: null,
  notRenewed: false,
  servesWhenFree: false,
  ...values,
});
const signed2027 = signing({
  memberUntil: "2027-12-31",
  signedOn: "2027-03-02",
});

describe("ministry signing", () => {
  it("lasts through the final minute of December 31, then is pending", () => {
    expect(
      getMinistrySigningStatus(signed2027, new Date(2027, 11, 31, 23, 59, 59)),
    ).toBe("signed");
    expect(
      getMinistrySigningStatus(signed2027, new Date(2028, 0, 1, 0, 0, 0)),
    ).toBe("pending");
  });
  it("stays pending until an operator marks it, however late", () => {
    const later = new Date(2029, 7, 1);
    expect(getMinistrySigningStatus(signed2027, later)).toBe("pending");
    expect(
      getMinistrySigningStatus({ ...signed2027, notRenewed: true }, later),
    ).toBe("not_renewed");
  });
  it("never treats an existing record as signed", () => {
    expect(getMinistrySigningStatus(signing())).toBe("unrecorded");
  });
  it("makes someone a member again when they sign late", () => {
    const august = new Date(2028, 7, 15);
    const renewed = createSigning(getSigningUntil(august), august);
    expect(renewed).toEqual({
      memberUntil: "2028-12-31",
      signedOn: "2028-08-15",
      notRenewed: false,
      servesWhenFree: false,
    });
    expect(getMinistrySigningStatus(renewed, august)).toBe("signed");
  });
  it("signs for next year throughout December, otherwise this year", () => {
    expect(getSigningUntil(new Date(2026, 10, 30, 23, 59))).toBe("2026-12-31");
    expect(getSigningUntil(new Date(2026, 11, 1))).toBe("2027-12-31");
    expect(getSigningUntil(new Date(2026, 11, 31, 23, 59))).toBe("2027-12-31");
    expect(getSigningUntil(new Date(2027, 0, 1))).toBe("2027-12-31");
  });
  it("counts someone who signs in December as a member right away", () => {
    const december = new Date(2026, 11, 30);
    const signedNow = createSigning(getSigningUntil(december), december);
    expect(getMinistrySigningStatus(signedNow, december)).toBe("signed");
    expect(getMinistrySigningStatus(signedNow, new Date(2027, 11, 31))).toBe(
      "signed",
    );
  });
  it("shows serves when free instead of any renewal status", () => {
    const today = new Date(2028, 0, 1);
    const free = { ...signed2027, servesWhenFree: true };
    expect(getMinistrySigningStatus(free, today)).toBe("when_free");
    expect(
      getMinistrySigningStatus(signing({ servesWhenFree: true }), today),
    ).toBe("when_free");
    expect(countSigned([free], today)).toEqual({ signed: 0, volunteers: 1 });
  });
  it("makes someone who serves when free a regular once they sign", () => {
    const today = new Date(2027, 4, 1);
    const signedNow = {
      ...signing({ servesWhenFree: true }),
      ...createSigning(getSigningUntil(today), today),
    };
    expect(getMinistrySigningStatus(signedNow, today)).toBe("signed");
    expect(getMinistrySigningStatus(signedNow, new Date(2028, 0, 1))).toBe(
      "pending",
    );
  });
  it("counts everyone unsigned as a volunteer", () => {
    expect(
      countSigned(
        [signed2027, signing(), signing({ notRenewed: true })],
        new Date(2027, 5, 1),
      ),
    ).toEqual({ signed: 1, volunteers: 2 });
  });
  it("formats dates without shifting the day", () => {
    expect(formatSigningDate("2027-12-31")).toBe("Dec 31, 2027");
  });
});
