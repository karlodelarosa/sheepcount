import { describe, expect, it } from "vitest";
import {
  countSigned,
  createSigning,
  formatSigningDate,
  getMinistrySigningStatus,
  getSigningOptions,
  type MinistrySigning,
} from "./ministry-signing";

const signing = (values: Partial<MinistrySigning> = {}): MinistrySigning => ({
  memberUntil: null,
  signedOn: null,
  notRenewed: false,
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
    const renewed = createSigning(getSigningOptions(august)[0], august);
    expect(renewed).toEqual({
      memberUntil: "2028-12-31",
      signedOn: "2028-08-15",
      notRenewed: false,
    });
    expect(getMinistrySigningStatus(renewed, august)).toBe("signed");
  });
  it("offers next year first in December only", () => {
    expect(getSigningOptions(new Date(2026, 11, 29))).toEqual([
      "2027-12-31",
      "2026-12-31",
    ]);
    expect(getSigningOptions(new Date(2027, 0, 1))).toEqual(["2027-12-31"]);
    expect(getSigningOptions(new Date(2027, 10, 30))).toEqual(["2027-12-31"]);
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
