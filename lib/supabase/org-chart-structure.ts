import type { SupabaseClient } from "@supabase/supabase-js";
import {
  validateStructure,
  type StructureNode,
} from "@/lib/org-chart-structure";

export async function fetchOrgChartStructure(
  supabase: SupabaseClient,
  organizationId: string,
): Promise<StructureNode[] | null> {
  const { data, error } = await supabase
    .from("organization_chart_structures")
    .select("nodes")
    .eq("organization_id", organizationId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const invalid = validateStructure(data.nodes);
  if (invalid) throw new Error(invalid);
  return data.nodes as StructureNode[];
}

export async function saveOrgChartStructure(
  supabase: SupabaseClient,
  organizationId: string,
  nodes: StructureNode[],
): Promise<StructureNode[]> {
  const invalid = validateStructure(nodes);
  if (invalid) throw new Error(invalid);
  const { data, error } = await supabase
    .from("organization_chart_structures")
    .upsert(
      { organization_id: organizationId, nodes },
      { onConflict: "organization_id" },
    )
    .select("nodes")
    .single();
  if (error) throw error;
  return data.nodes as StructureNode[];
}
