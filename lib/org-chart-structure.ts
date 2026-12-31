import type { AdminPosition } from "@/lib/supabase/leadership";
import type {
  WorkMinistry,
  WorkMinistryTeam,
} from "@/lib/supabase/work-ministries";

export const STRUCTURE_SOURCE_LABELS = {
  head_pastor: "Head Pastor",
  position: "Administrative position",
  ministry: "Ministry head",
  team: "Team head",
  person: "Choose a person",
  heading: "Heading only",
} as const;

export type StructureNode = {
  id: string;
  parentId: string | null;
  label: string;
  source: keyof typeof STRUCTURE_SOURCE_LABELS;
  sourceId: string | null;
  sortOrder: number;
};

export type StructureSources = {
  headPastorPersonId: string | null;
  people: { id: string; name: string }[];
  positions: AdminPosition[];
  ministries: Pick<
    WorkMinistry,
    "id" | "name" | "headPersonId" | "sortOrder"
  >[];
  teams: Pick<
    WorkMinistryTeam,
    "id" | "name" | "headPersonId" | "sortOrder" | "ministryId"
  >[];
};

export function resolveStructureNode(
  node: StructureNode,
  sources: StructureSources,
) {
  let title = "Heading";
  let personId: string | null = null;
  let missing = false;
  switch (node.source) {
    case "head_pastor":
      title = "Head Pastor";
      personId = sources.headPastorPersonId;
      break;
    case "position": {
      title = node.sourceId ?? "Choose a position";
      const position = sources.positions
        .filter(p => p.status === "active" && p.title === node.sourceId)
        .sort(
          (a, b) =>
            b.appointedDate.localeCompare(a.appointedDate) ||
            a.id.localeCompare(b.id),
        )[0];
      personId = position?.personId ?? null;
      // A fixed office can be vacant and still belong on the chart.
      missing =
        !["Secretary", "Treasurer", "Head Pastor"].includes(title) &&
        !sources.positions.some(p => p.title === node.sourceId);
      break;
    }
    case "ministry":
    case "team": {
      const record = (
        node.source === "ministry" ? sources.ministries : sources.teams
      ).find(item => item.id === node.sourceId);
      title = record?.name ?? "Source unavailable";
      personId = record?.headPersonId ?? null;
      missing = !record;
      break;
    }
    case "person": {
      const person = sources.people.find(p => p.id === node.sourceId);
      title = person?.name ?? "Person unavailable";
      personId = person?.id ?? null;
      missing = !person;
      break;
    }
  }
  return {
    title: node.label.trim() || title,
    personName: sources.people.find(p => p.id === personId)?.name ?? null,
    missing,
  };
}

export function sortStructureNodes(nodes: StructureNode[]) {
  return [...nodes].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id),
  );
}

export function createDefaultStructure(
  sources: StructureSources,
): StructureNode[] {
  const nodes: StructureNode[] = [
    {
      id: "head-pastor",
      parentId: null,
      label: "",
      source: "head_pastor",
      sourceId: null,
      sortOrder: 0,
    },
    ...["Secretary", "Treasurer"].map(
      (title, i): StructureNode => ({
        id: title.toLowerCase(),
        parentId: "head-pastor",
        label: "",
        source: "position",
        sourceId: title,
        sortOrder: i,
      }),
    ),
  ];
  for (const [i, ministry] of [...sources.ministries]
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .entries()) {
    nodes.push({
      id: `ministry:${ministry.id}`,
      parentId: "head-pastor",
      label: "",
      source: "ministry",
      sourceId: ministry.id,
      sortOrder: i + 2,
    });
    nodes.push(
      ...sources.teams
        .filter(t => t.ministryId === ministry.id)
        .sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
        )
        .map(
          (team, j): StructureNode => ({
            id: `team:${team.id}`,
            parentId: `ministry:${ministry.id}`,
            label: "",
            source: "team",
            sourceId: team.id,
            sortOrder: j,
          }),
        ),
    );
  }
  return nodes;
}

export function validateStructure(
  value: unknown,
  sources?: StructureSources,
): string | null {
  if (!Array.isArray(value)) return "The structure must be a list of boxes.";
  if (value.length > 200) return "Use no more than 200 boxes.";
  const nodes: StructureNode[] = [];
  const ids = new Set<string>();
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      return "Each box needs valid fields.";
    const n = item as Record<string, unknown>;
    if (
      typeof n.id !== "string" ||
      !n.id.trim() ||
      n.id.length > 120 ||
      ids.has(n.id)
    )
      return "Each box needs a unique ID.";
    if (typeof n.label !== "string" || n.label.length > 120)
      return "Box titles must be at most 120 characters.";
    if (
      typeof n.source !== "string" ||
      !Object.hasOwn(STRUCTURE_SOURCE_LABELS, n.source)
    )
      return "Choose a valid source for each box.";
    if (n.parentId !== null && typeof n.parentId !== "string")
      return "Choose which box this reports to.";
    if (
      !Number.isInteger(n.sortOrder) ||
      (n.sortOrder as number) < 0 ||
      (n.sortOrder as number) > 9999
    )
      return "Display order must be a whole number from 0 to 9999.";
    if (
      n.sourceId !== null &&
      (typeof n.sourceId !== "string" ||
        !n.sourceId.trim() ||
        n.sourceId.length > 120)
    )
      return "Choose a valid linked record.";
    if (["head_pastor", "heading"].includes(n.source)) {
      if (n.sourceId !== null)
        return "This source does not need a linked record.";
    } else if (!n.sourceId) return "Choose a linked record for each box.";
    if (n.source === "heading" && !n.label.trim())
      return "Give each heading a title.";
    ids.add(n.id);
    nodes.push(item as StructureNode);
  }
  const byId = new Map(nodes.map(n => [n.id, n]));
  for (const n of nodes) {
    if (n.parentId === n.id) return "A box cannot report to itself.";
    if (n.parentId !== null && !byId.has(n.parentId))
      return "A box reports to a box that no longer exists.";
    const visited = new Set<string>();
    let current: StructureNode | undefined = n;
    while (current) {
      if (visited.has(current.id)) return "Reporting lines cannot form a loop.";
      visited.add(current.id);
      if (visited.size > 30) return "Use no more than 30 levels.";
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    if (sources && resolveStructureNode(n, sources).missing)
      return "A linked source is unavailable. Choose another source or remove that box.";
  }
  return null;
}

export function getParentOptions(nodes: StructureNode[], nodeId: string) {
  return nodes.filter(candidate => {
    const visited = new Set<string>();
    let current: StructureNode | undefined = candidate;
    while (current) {
      if (current.id === nodeId || visited.has(current.id)) return false;
      visited.add(current.id);
      current = nodes.find(n => n.id === current?.parentId);
    }
    return true;
  });
}

export function removeStructureNode(nodes: StructureNode[], nodeId: string) {
  const removed = nodes.find(n => n.id === nodeId);
  return nodes
    .filter(n => n.id !== nodeId)
    .map(n =>
      n.parentId === nodeId ? { ...n, parentId: removed?.parentId ?? null } : n,
    );
}
