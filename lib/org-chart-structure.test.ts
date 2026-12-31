import { describe, expect, it } from "vitest";
import {
  createDefaultStructure,
  getParentOptions,
  removeStructureNode,
  resolveStructureNode,
  validateStructure,
  type StructureNode,
  type StructureSources,
} from "./org-chart-structure";

const node = (id: string, parentId: string | null = null): StructureNode => ({
  id,
  parentId,
  label: id,
  source: "heading",
  sourceId: null,
  sortOrder: 0,
});
const sources: StructureSources = {
  headPastorPersonId: "pastor",
  people: [
    { id: "pastor", name: "Pastor Ana" },
    { id: "bea", name: "Bea" },
  ],
  positions: [
    {
      id: "old",
      title: "Secretary",
      personId: "pastor",
      status: "inactive",
      appointedDate: "2026-01-01",
      term: "2026",
    },
    {
      id: "new",
      title: "Secretary",
      personId: "bea",
      status: "active",
      appointedDate: "2026-12-01",
      term: "2026",
    },
  ],
  ministries: [
    { id: "worship", name: "Worship", headPersonId: "bea", sortOrder: 0 },
  ],
  teams: [
    {
      id: "music",
      ministryId: "worship",
      name: "Music",
      headPersonId: "pastor",
      sortOrder: 0,
    },
  ],
};

describe("organization structure", () => {
  it("starts with pastor, officers, ministries, and teams linked to current sources", () => {
    const defaults = createDefaultStructure(sources);
    expect(defaults.map(n => n.source)).toEqual([
      "head_pastor",
      "position",
      "position",
      "ministry",
      "team",
    ]);
    expect(defaults.find(n => n.source === "ministry")?.parentId).toBe(
      "head-pastor",
    );
    expect(defaults.find(n => n.source === "team")?.parentId).toBe(
      "ministry:worship",
    );
    expect(validateStructure(defaults, sources)).toBeNull();
  });

  it("allows officers under different branches and multiple top-level boxes", () => {
    expect(
      validateStructure([
        node("pastor"),
        node("finance"),
        node("secretary", "pastor"),
        node("treasurer", "finance"),
      ]),
    ).toBeNull();
  });

  it("rejects loops, self-reporting, missing parents, and duplicate IDs", () => {
    expect(validateStructure([node("a", "b"), node("b", "a")])).toMatch(
      /loop/i,
    );
    expect(validateStructure([node("a", "a")])).toMatch(/itself/i);
    expect(validateStructure([node("a", "missing")])).toMatch(/reports to/i);
    expect(validateStructure([node("a"), node("a")])).toMatch(/unique/i);
  });

  it("rejects invalid shapes, blank headings, excessive depth, and invalid order", () => {
    for (const invalid of [
      null,
      {},
      [null],
      [{ ...node("a"), source: "unknown" }],
    ]) {
      expect(validateStructure(invalid)).not.toBeNull();
    }
    expect(validateStructure([{ ...node("a"), label: " " }])).toMatch(/title/i);
    expect(validateStructure([{ ...node("a"), sortOrder: -1 }])).toMatch(
      /order/i,
    );
    expect(
      validateStructure(
        Array.from({ length: 31 }, (_, i) =>
          node(String(i), i ? String(i - 1) : null),
        ),
      ),
    ).toMatch(/30 levels/i);
    expect(
      validateStructure(Array.from({ length: 201 }, (_, i) => node(String(i)))),
    ).toMatch(/200/i);
  });

  it("excludes the box and all descendants from possible parents", () => {
    const nodes = [node("a"), node("b", "a"), node("c", "b"), node("d")];
    expect(getParentOptions(nodes, "a").map(n => n.id)).toEqual(["d"]);
  });

  it("removes only the chosen box and moves children up one level", () => {
    const nodes = [node("a"), node("b", "a"), node("c", "b")];
    expect(removeStructureNode(nodes, "b")).toEqual([
      node("a"),
      node("c", "a"),
    ]);
    expect(nodes[2].parentId).toBe("b");
    expect(removeStructureNode(nodes, "a")[0].parentId).toBeNull();
  });

  it("resolves current people, active appointments, and ministry/team heads", () => {
    const linked = (
      source: StructureNode["source"],
      sourceId: string | null,
    ) => ({ ...node("linked"), label: "", source, sourceId });
    expect(
      resolveStructureNode(linked("head_pastor", null), sources).personName,
    ).toBe("Pastor Ana");
    expect(
      resolveStructureNode(linked("position", "Secretary"), sources).personName,
    ).toBe("Bea");
    expect(
      resolveStructureNode(linked("ministry", "worship"), sources),
    ).toMatchObject({ title: "Worship", personName: "Bea", missing: false });
    expect(
      resolveStructureNode(linked("team", "music"), sources).personName,
    ).toBe("Pastor Ana");
    expect(resolveStructureNode(linked("person", "bea"), sources).title).toBe(
      "Bea",
    );
    const renamed = {
      ...sources,
      ministries: [
        {
          ...sources.ministries[0],
          name: "Music & Worship",
          headPersonId: "pastor",
        },
      ],
    };
    expect(
      resolveStructureNode(linked("ministry", "worship"), renamed),
    ).toMatchObject({ title: "Music & Worship", personName: "Pastor Ana" });
  });

  it("shows deleted sources as unavailable and rejects saving stale links", () => {
    const missing: StructureNode = {
      ...node("x"),
      source: "ministry",
      sourceId: "deleted",
    };
    expect(resolveStructureNode(missing, sources).missing).toBe(true);
    expect(validateStructure([missing], sources)).toMatch(/unavailable/i);
    expect(
      resolveStructureNode(
        { ...missing, source: "position", sourceId: "Treasurer" },
        sources,
      ),
    ).toMatchObject({ personName: null, missing: false });
  });
});
