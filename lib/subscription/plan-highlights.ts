import type { SubscriptionPlan } from "@/lib/supabase/subscription";
import { hasFeature } from "@/lib/subscription/entitlements";
import { isGroupEnabled, isItemEnabled } from "@/lib/subscription/entitlements";
import type { ModuleGroupKey, ModuleItemKey } from "@/lib/subscription/plans";

const PLAN_GROUP_LABELS: Record<ModuleGroupKey, string> = {
  dashboard: "Dashboard",
  people_membership: "People & Membership",
  life_events: "Life Events",
  groups_ministry: "Groups & Ministry",
  attendance: "Attendance",
  development: "Development",
  leadership: "Leadership",
  growth_track: "Growth Track",
  operations: "Operations",
  ministry_planning: "Ministry Planning",
  finance_projects: "Finance & Giving",
};

const PLAN_ITEM_LABELS: Partial<Record<ModuleItemKey, string>> = {
  water_baptism: "Water Baptism",
  weddings: "Weddings",
  dedications: "Child Dedication",
  memorials: "Memorial Records",
  growth_track: "Growth Track",
  outreach: "Outreach",
  properties: "Properties",
  financial: "Financial",
  goal_projects: "Fundraising Campaigns",
  church_goals: "Vision & Themes",
};

export function getPlanHighlights(plan: SubscriptionPlan): string[] {
  const highlights: string[] = [];

  for (const [key, label] of Object.entries(PLAN_GROUP_LABELS)) {
    if (isGroupEnabled(plan.modules, key as ModuleGroupKey)) {
      highlights.push(label);
    }
  }

  for (const [key, label] of Object.entries(PLAN_ITEM_LABELS)) {
    if (label && isItemEnabled(plan.modules, key as ModuleItemKey)) {
      highlights.push(label);
    }
  }

  if (hasFeature(plan, "audit_trail")) {
    highlights.push("Audit Trail");
  }

  if (hasFeature(plan, "circles_access")) {
    highlights.push("Circles Member App");
  }

  return [...new Set(highlights)];
}

export function formatPlanLimit(value: number, label: string): string {
  return `Up to ${value.toLocaleString()} ${label}`;
}
