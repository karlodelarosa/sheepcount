"use client";

import { useState } from "react";
import {
  Briefcase,
  Layers,
  Pencil,
  Search,
  UserPlus,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { PersonSelect } from "@/components/person-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useReturnFocus } from "../_lib/use-return-focus";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import { usePeople } from "@/lib/people";
import type {
  WorkMinistry,
  WorkMinistryMember,
} from "@/lib/supabase/work-ministries";
import { isConfiguredMinistryAssignment } from "@/lib/work-ministry-assignment";
import { formatMinistryAssignmentLabel } from "@/lib/work-ministry-labels";
import { MinistryAssignmentFields } from "./ministry-assignment-fields";

const softAccent =
  "bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]";

function EditAssignment({
  member,
  personName,
  onClose,
}: {
  member: WorkMinistryMember;
  personName: string;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  const {
    getMinistryTeams,
    workMinistryTeamRoles,
    updateWorkMinistryMemberById,
    isSaving,
  } = useGroupsMinistry();
  const [teamId, setTeamId] = useState(member.teamId ?? "");
  const [serviceRole, setServiceRole] = useState(member.serviceRole);
  const [role, setRole] = useState(member.role || "Member");
  const [error, setError] = useState("");
  const teams = getMinistryTeams(member.ministryId);
  const valid = isConfiguredMinistryAssignment(
    member.ministryId,
    teamId,
    serviceRole,
    teams,
    workMinistryTeamRoles,
  );
  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={returnFocus}
        className="max-h-[90dvh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>Edit Member Assignment</DialogTitle>
          <DialogDescription>
            Update the team and role for {personName}.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async event => {
            event.preventDefault();
            if (!valid || isSaving) return;
            setError("");
            if (
              await updateWorkMinistryMemberById(member.id, {
                teamId,
                serviceRole,
                role,
              })
            )
              onClose();
            else
              setError("Unable to update this assignment. Please try again.");
          }}
        >
          <MinistryAssignmentFields
            teams={teams}
            roles={workMinistryTeamRoles}
            teamId={teamId}
            serviceRole={serviceRole}
            leadershipRole={role}
            onTeamChange={id => {
              setTeamId(id);
              setServiceRole("");
            }}
            onServiceRoleChange={setServiceRole}
            onLeadershipRoleChange={setRole}
            disabled={isSaving}
          />
          {!valid && (
            <p className="text-sm text-muted-foreground">
              Choose a team and one of its configured roles.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              type="submit"
              disabled={!valid || isSaving}
            >
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MinistryMembersPanel({
  ministry,
  onSettings,
  onSetup,
}: {
  ministry: WorkMinistry;
  onSettings: () => void;
  onSetup: (tab: "teams" | "roles") => void;
}) {
  const { people } = usePeople();
  const {
    getMinistryTeams,
    workMinistryTeamRoles,
    workMinistryMembers,
    assignWorkMinistryMember,
    removeWorkMinistryMemberById,
    isSaving,
  } = useGroupsMinistry();
  const teams = getMinistryTeams(ministry.id);
  const members = workMinistryMembers
    .filter(member => member.ministryId === ministry.id)
    .map(member => ({
      ...member,
      person: people.find(person => person.id === member.personId),
      team: teams.find(team => team.id === member.teamId),
    }));
  const head = people.find(person => person.id === ministry.headPersonId);
  const available = people.filter(
    person => !members.some(member => member.personId === person.id),
  );
  const [personId, setPersonId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [serviceRole, setServiceRole] = useState("");
  const [role, setRole] = useState("Member");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<WorkMinistryMember | null>(null);
  const unassigned = members.filter(member => !member.team);
  const currentFilter =
    filter === "unassigned" || teams.some(team => team.id === filter)
      ? filter
      : "all";
  const filters = [
    { id: "all", name: "All", count: members.length },
    ...teams.map(team => ({
      id: team.id,
      name: team.name,
      count: members.filter(member => member.teamId === team.id).length,
    })),
    ...(unassigned.length
      ? [{ id: "unassigned", name: "Unassigned", count: unassigned.length }]
      : []),
  ];
  const filtered = members.filter(member =>
    (member.person?.name ?? "Unknown person")
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const sections = [
    ...teams.map(team => ({
      id: team.id,
      name: team.name,
      members: filtered.filter(member => member.teamId === team.id),
    })),
    ...(unassigned.length
      ? [
          {
            id: "unassigned",
            name: "Unassigned to team",
            members: filtered.filter(member => !member.team),
          },
        ]
      : []),
  ].filter(section => currentFilter === "all" || section.id === currentFilter);
  const visibleCount = sections.reduce(
    (count, section) => count + section.members.length,
    0,
  );
  const valid =
    available.some(person => person.id === personId) &&
    isConfiguredMinistryAssignment(
      ministry.id,
      teamId,
      serviceRole,
      teams,
      workMinistryTeamRoles,
    );
  const needsRoles =
    teams.length > 0 &&
    (teamId
      ? !workMinistryTeamRoles.some(option => option.teamId === teamId)
      : !workMinistryTeamRoles.some(option =>
          teams.some(team => team.id === option.teamId),
        ));
  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || isSaving) return;
    setError("");
    if (
      await assignWorkMinistryMember(ministry.id, personId, role, {
        teamId,
        serviceRole,
      })
    ) {
      setPersonId("");
      setTeamId("");
      setServiceRole("");
      setRole("Member");
    } else setError("Unable to add this member. Please try again.");
  }
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-6">
        <Card className="bg-card shadow-sm">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <h2 className="flex min-w-0 items-center gap-3 text-base font-semibold leading-tight">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${softAccent}`}
              >
                <Briefcase className="size-5" />
              </span>
              Ministry Overview
            </h2>
            <Button size="sm" variant="outline" onClick={onSettings}>
              <Pencil />
              Edit
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
              {ministry.description || "Add a description in Settings."}
            </p>
            <dl className="divide-y border-t text-sm">
              {[
                {
                  label: "Head",
                  value: head?.name ?? "Not assigned",
                  icon: UserRound,
                },
                { label: "Members", value: members.length, icon: Users },
                { label: "Teams", value: teams.length, icon: Layers },
              ].map(item => (
                <div key={item.label} className="grid grid-cols-2 gap-3 py-2.5">
                  <dt className="flex items-center gap-2">
                    <item.icon className="size-4 text-muted-foreground" />
                    {item.label}
                  </dt>
                  <dd className="break-words">{item.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
        <Card id="add-member" className="scroll-mt-24 bg-card shadow-sm">
          <CardHeader>
            <h2 className="flex min-w-0 items-center gap-3 text-base font-semibold leading-tight">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${softAccent}`}
              >
                <UserPlus className="size-5" />
              </span>
              Add New Member
            </h2>
            <CardDescription>
              Assign a person to a team and their service role.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={add} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="member-person">Select Person</Label>
                <PersonSelect
                  id="member-person"
                  people={available}
                  value={personId}
                  onValueChange={setPersonId}
                  placeholder="Choose a person"
                  disabled={isSaving}
                />
              </div>
              <MinistryAssignmentFields
                teams={teams}
                roles={workMinistryTeamRoles}
                teamId={teamId}
                serviceRole={serviceRole}
                leadershipRole={role}
                onTeamChange={id => {
                  setTeamId(id);
                  setServiceRole("");
                }}
                onServiceRoleChange={setServiceRole}
                onLeadershipRoleChange={setRole}
                disabled={isSaving}
              />
              {(!teams.length || needsRoles) && (
                <div className="rounded-lg border border-dashed p-3 text-sm">
                  <p className="text-muted-foreground">
                    {!teams.length
                      ? "Set up a team before adding members."
                      : "Configure roles for your team before adding members."}
                  </p>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto px-0 pt-2 text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
                    onClick={() => onSetup(teams.length ? "roles" : "teams")}
                  >
                    {teams.length ? "Set Up Roles" : "Set Up Teams"}
                  </Button>
                </div>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                variant="accent"
                className="w-full"
                disabled={!valid || isSaving}
              >
                <UserPlus />
                {isSaving ? "Saving…" : "Add to Ministry"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Card className="min-w-0 bg-card shadow-sm lg:col-span-2">
        <CardHeader className="gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">
              Current Members ({members.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search members"
                placeholder="Search members…"
                className="pl-9"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter members by team"
          >
            {filters.map(item => (
              <Button
                key={item.id}
                size="sm"
                variant={currentFilter === item.id ? "accent" : "outline"}
                aria-pressed={currentFilter === item.id}
                onClick={() => setFilter(item.id)}
                className="max-w-full"
              >
                <span className="truncate">{item.name}</span>
                <span className="rounded-md bg-background/20 px-1.5 tabular-nums">
                  {item.count}
                </span>
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {visibleCount === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {search || currentFilter !== "all"
                ? "No members match your search or selected team."
                : "No members have been assigned yet."}
            </p>
          )}
          {sections.map(section => (
            <section key={section.id}>
              <h3
                className={`rounded-lg px-3 py-2 text-sm font-medium ${softAccent}`}
              >
                {section.name} ({section.members.length})
              </h3>
              <ul className="divide-y">
                {section.members.map(member => (
                  <li
                    key={member.id}
                    className="flex flex-wrap items-center gap-3 py-3"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-sm text-background">
                      {member.person?.name?.charAt(0) ?? "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-medium">
                        {member.person?.name ?? "Unknown person"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {member.person?.householdName}
                      </p>
                    </div>
                    <div className="flex max-w-full items-center gap-1">
                      <Badge
                        variant="secondary"
                        className="max-w-48 break-words whitespace-normal text-xs"
                      >
                        {formatMinistryAssignmentLabel(member)}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit assignment for ${member.person?.name ?? "member"}`}
                        disabled={isSaving}
                        onClick={() => setEditing(member)}
                      >
                        <Pencil />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive"
                        aria-label={`Remove ${member.person?.name ?? "member"} from ministry`}
                        disabled={isSaving}
                        onClick={() =>
                          void removeWorkMinistryMemberById(member.id)
                        }
                      >
                        <X />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </CardContent>
      </Card>
      {editing && (
        <EditAssignment
          member={editing}
          personName={
            people.find(person => person.id === editing.personId)?.name ??
            "member"
          }
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
