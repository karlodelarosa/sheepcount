"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTenant } from "@/app/providers/tenant-provider";
import { createClient } from "@/lib/supabase/client";
import { getOrganizationId } from "@/lib/supabase/tenant";
import {
  fetchOrgChartStructure,
  saveOrgChartStructure,
} from "@/lib/supabase/org-chart-structure";
import type { StructureNode } from "@/lib/org-chart-structure";

export function useOrgChartStructure() {
  const { tenant, isLoading: tenantLoading } = useTenant();
  const organizationId = getOrganizationId(tenant);
  const currentOrganization = useRef(organizationId);
  currentOrganization.current = organizationId;
  const supabase = useMemo(() => createClient(), []);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{
    organizationId: string | null;
    nodes: StructureNode[] | null;
    error: string | null;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (tenantLoading || !organizationId) return;
    let active = true;
    setState(null);
    void fetchOrgChartStructure(supabase, organizationId)
      .then(nodes => {
        if (active) setState({ organizationId, nodes, error: null });
      })
      .catch((error: unknown) => {
        const code =
          error && typeof error === "object" && "code" in error
            ? error.code
            : null;
        if (active)
          setState({
            organizationId,
            nodes: null,
            error:
              code === "42P01" || code === "PGRST205"
                ? "Structure editing needs a database update. Your current ministry chart is still available."
                : "We couldn't load your saved structure. Try again before making changes.",
          });
      });
    return () => {
      active = false;
    };
  }, [attempt, organizationId, supabase, tenantLoading]);

  const scopedState = state?.organizationId === organizationId ? state : null;
  return {
    nodes: scopedState?.nodes ?? null,
    isLoading: tenantLoading || (!!organizationId && !scopedState),
    loadError: scopedState?.error ?? null,
    canEdit: !!organizationId && !!scopedState && !scopedState.error,
    isSaving,
    retry: () => setAttempt(value => value + 1),
    save: async (nodes: StructureNode[]) => {
      if (!organizationId || !scopedState || scopedState.error || isSaving)
        return false;
      setIsSaving(true);
      try {
        const saved = await saveOrgChartStructure(
          supabase,
          organizationId,
          nodes,
        );
        if (currentOrganization.current !== organizationId) return false;
        setState({ organizationId, nodes: saved, error: null });
        return true;
      } finally {
        setIsSaving(false);
      }
    },
  };
}
