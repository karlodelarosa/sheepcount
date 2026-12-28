"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Layers,
  Settings,
  UserCog,
  Users,
} from "lucide-react";
import { PageSkeleton } from "@/components/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import { DeleteMinistryButton } from "../_components/delete-ministry-button";
import { AssignDepartmentHeadDialog } from "../_components/assign-department-head-dialog";
import { MinistrySettingsDialog } from "../_components/ministry-settings-dialog";
import { MinistryMembersPanel } from "../_components/ministry-members-panel";
import { MinistryTeamsPanel } from "../_components/ministry-teams-panel";
import { MinistryRolesPanel } from "../_components/ministry-roles-panel";
import { getMinistryContents } from "../_lib/directory";

export type MinistryTab = "members" | "teams" | "roles";

export function MinistryDetailPage({
  ministryId,
  initialTab = "members",
}: {
  ministryId: string;
  initialTab?: MinistryTab;
}) {
  const {
    workMinistries,
    workMinistryMembers,
    workMinistryTeamRoles,
    getMinistryTeams,
    removeWorkMinistryById,
    hydrated,
  } = useGroupsMinistry();
  const [tab, setTab] = useState<string>(initialTab);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);
  const [headOpen, setHeadOpen] = useState(false);
  const [roleTeamFilter, setRoleTeamFilter] = useState("all");
  const ministry = workMinistries.find(item => item.id === ministryId);
  const teams = getMinistryTeams(ministryId);
  const memberCount = workMinistryMembers.filter(
    member => member.ministryId === ministryId,
  ).length;
  const roleCount = workMinistryTeamRoles.filter(role =>
    teams.some(team => team.id === role.teamId),
  ).length;
  const needsTeams = teams.length === 0;
  const needsRoles = teams.some(
    team => !workMinistryTeamRoles.some(role => role.teamId === team.id),
  );

  if (!hydrated) return <PageSkeleton message="Loading ministry…" />;
  if (!ministry && deleting)
    return <PageSkeleton message="Returning to Work Ministry…" />;
  if (!ministry)
    return (
      <div className="space-y-4 py-12 text-center">
        <h1 className="text-xl font-semibold">Ministry not found</h1>
        <Button asChild variant="outline">
          <Link href="/work-ministry">Back to Work Ministry</Link>
        </Button>
      </div>
    );

  function setup(next: "teams" | "roles") {
    if (next === "roles") setRoleTeamFilter("all");
    setTab(next);
  }

  const contents = getMinistryContents(ministry, workMinistryMembers, teams);

  async function deleteMinistry() {
    setDeleting(true);
    const deleted = await removeWorkMinistryById(ministryId);
    if (deleted) router.replace("/work-ministry");
    else setDeleting(false);
    return deleted;
  }

  return (
    <div className="relative isolate min-w-0 space-y-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-48 overflow-hidden"
      >
        <div className="absolute -right-24 top-6 h-72 w-2/3 rounded-[50%] bg-[var(--accent-color-soft)] opacity-40" />
      </div>
      <header className="flex flex-wrap items-start justify-between gap-5 py-2">
        <div className="flex w-full min-w-0 items-start gap-3 sm:w-auto sm:flex-1 sm:gap-4">
          <Button
            asChild
            variant="outline"
            size="icon"
            className="mt-2 shrink-0 rounded-full"
          >
            <Link href="/work-ministry" aria-label="Back to Work Ministry">
              <ArrowLeft />
            </Link>
          </Button>
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
            <Briefcase className="size-7" />
          </span>
          <div className="min-w-0 pt-1">
            <h1 className="break-words text-2xl font-bold tracking-tight">
              {ministry.name}
            </h1>
            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
              {ministry.description || "Add a description in Settings."}
            </p>
          </div>
        </div>
        <div className="space-y-2 sm:pt-2">
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => setHeadOpen(true)}>
              <UserCog />
              Ministry Head
            </Button>
            <Button variant="outline" onClick={() => setSettingsOpen(true)}>
              <Settings />
              Settings
            </Button>
            <DeleteMinistryButton
              ministry={ministry}
              onDelete={deleteMinistry}
              disabled={contents.length > 0}
              aria-describedby={
                contents.length > 0 ? "ministry-delete-reason" : undefined
              }
            />
          </div>
          {contents.length > 0 && (
            <p
              id="ministry-delete-reason"
              className="text-xs text-muted-foreground sm:text-right"
            >
              Can&apos;t delete: has {contents.join(", ")}
            </p>
          )}
        </div>
      </header>
      <Tabs value={tab} onValueChange={setTab} className="gap-6">
        <TabsList aria-label="Ministry details">
          <TabsTrigger value="members">
            <Users />
            Members<Badge variant="secondary">{memberCount}</Badge>
          </TabsTrigger>
          <TabsTrigger value="teams">
            <Layers />
            Teams<Badge variant="secondary">{teams.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="roles">
            <Award />
            Roles<Badge variant="secondary">{roleCount}</Badge>
          </TabsTrigger>
        </TabsList>
        {(needsTeams || needsRoles) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent-color-border)] bg-[var(--accent-color-soft)] px-4 py-3">
            <div>
              <p className="text-sm font-medium">
                Complete your ministry setup
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {needsTeams
                  ? "Step 1: Create a team. Step 2: Add its service roles."
                  : "Your teams are ready. Next, add service roles to each team."}
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => setup(needsTeams ? "teams" : "roles")}
            >
              {needsTeams ? "Set Up Teams" : "Set Up Roles"}
            </Button>
          </div>
        )}
        <TabsContent value="members">
          <MinistryMembersPanel
            ministry={ministry}
            onSettings={() => setSettingsOpen(true)}
            onSetup={setup}
          />
        </TabsContent>
        <TabsContent value="teams">
          <MinistryTeamsPanel
            ministryId={ministryId}
            onManageRoles={teamId => {
              setRoleTeamFilter(teamId);
              setTab("roles");
            }}
          />
        </TabsContent>
        <TabsContent value="roles">
          <MinistryRolesPanel
            ministryId={ministryId}
            teamFilter={roleTeamFilter}
            onTeamFilterChange={setRoleTeamFilter}
            onSetupTeams={() => setup("teams")}
          />
        </TabsContent>
      </Tabs>
      {settingsOpen && (
        <MinistrySettingsDialog
          ministry={ministry}
          onClose={() => setSettingsOpen(false)}
        />
      )}
      {headOpen && (
        <AssignDepartmentHeadDialog
          open={headOpen}
          onOpenChange={setHeadOpen}
          ministryId={ministryId}
          ministryName={ministry.name}
          currentHeadPersonId={ministry.headPersonId}
        />
      )}
    </div>
  );
}
