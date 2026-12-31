import type { WorkMinistry } from "@/lib/supabase/work-ministries";

const FIXED_POSITIONS = ["Head Pastor", "Secretary", "Treasurer"];

export function getAdminPositionOptions(
  ministries: Pick<WorkMinistry, "name" | "sortOrder">[],
): string[] {
  const options = [...FIXED_POSITIONS];
  const seen = new Set(options.map(title => title.toLowerCase()));

  for (const ministry of [...ministries].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name),
  )) {
    const title = ministry.name.trim();
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    options.push(title);
    seen.add(key);
  }

  return options;
}
