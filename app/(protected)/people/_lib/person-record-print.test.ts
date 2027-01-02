import { describe, expect, it } from "vitest";
import {
  buildPersonRecordHtml,
  formatRecordDate,
  type PersonRecordPrintData,
} from "./person-record-print";

const data: PersonRecordPrintData = {
  organization: {
    name: "Test Church",
    address: "1 Main St",
    phone: "555-0100",
    logoUrl: null,
  },
  name: "Jamie Rivera",
  memberId: "TEST26001",
  summary: ["Worker", "Active"],
  sections: [],
  printedOn: new Date(2027, 0, 2),
};

describe("buildPersonRecordHtml", () => {
  it("prints identity, fields, and entries", () => {
    const html = buildPersonRecordHtml({
      ...data,
      sections: [
        { title: "Contact", fields: [{ label: "Phone", value: "555-0101" }] },
        {
          title: "Ministries",
          entries: [
            {
              title: "Music",
              details: ["Singer", null, "Signed"],
              date: "2026",
            },
          ],
        },
      ],
    });
    expect(html).toContain("Jamie Rivera");
    expect(html).toContain("ID TEST26001");
    expect(html).toContain("Worker · Active");
    expect(html).toContain("555-0101");
    expect(html).toContain("Singer · Signed");
    expect(html).toContain("Printed January 2, 2027");
  });

  it("marks missing fields but leaves out empty sections", () => {
    const html = buildPersonRecordHtml({
      ...data,
      sections: [
        { title: "Contact", fields: [{ label: "Email", value: " " }] },
        { title: "Training", entries: [] },
        { title: "Household" },
      ],
    });
    expect(html).toContain("Not provided");
    expect(html).not.toContain("Training");
    expect(html).not.toContain("Household");
  });

  it("escapes recorded text", () => {
    const html = buildPersonRecordHtml({
      ...data,
      name: "<script>x</script>",
      sections: [
        {
          title: "Groups",
          entries: [{ title: "<b>A</b>", details: ['"><img src=x>'] }],
        },
      ],
    });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>A</b>");
    expect(html).not.toContain("<img");
  });
});

describe("formatRecordDate", () => {
  it("keeps date-only values on their calendar day", () => {
    expect(formatRecordDate("1990-03-01")).toBe("March 1, 1990");
  });

  it("returns nothing for missing or invalid dates", () => {
    expect(formatRecordDate("")).toBe("");
    expect(formatRecordDate(null)).toBe("");
    expect(formatRecordDate("unknown")).toBe("");
  });
});
