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
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { getMembershipDisplayLabel } from "@/lib/membership-path";
import {
  countSigned,
  createSigning,
  formatSigningDate,
  getSigningOptions,
  isSignedMinistryMember,
} from "@/lib/ministry-signing";
import { usePeople } from "@/lib/people";
import type {
  WorkMinistry,
  WorkMinistryMember,
} from "@/lib/supabase/work-ministries";
import { isConfiguredMinistryAssignment } from "@/lib/work-ministry-assignment";
import { formatMinistryAssignmentLabel } from "@/lib/work-ministry-labels";
import { useSigningActions } from "../_lib/use-signing-actions";
import { MinistryAssignmentFields } from "./ministry-assignment-fields";
import { MinistrySigningMenu } from "./ministry-signing-menu";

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
  const [selected, setSelected] = useState<string[]>([]);
  const applySigning = useSigningActions();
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
  const visible = filtered.filter(
    member =>
      currentFilter === "all" ||
      (currentFilter === "unassigned"
        ? !member.team
        : member.teamId === currentFilter),
  );
  const signedMembers = visible.filter(member =>
    isSignedMinistryMember(member),
  );
  const volunteers = visible.filter(member => !isSignedMinistryMember(member));
  const selectedVolunteers = volunteers.filter(member =>
    selected.includes(member.id),
  );
  const totals = countSigned(members);
  const sections = [
    {
      id: "signed",
      title: "Ministry Members",
      hint: "Signed and current",
      empty: "No signed members here yet.",
      members: signedMembers,
    },
    {
      id: "volunteers",
      title: "Volunteers",
      hint: "Serving, not signed",
      empty: "Everyone here has signed.",
      members: volunteers,
    },
  ];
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
  async function signSelected(until: string) {
    const count = selectedVolunteers.length;
    if (
      await applySigning(
        selectedVolunteers,
        createSigning(until),
        `${count} ${count === 1 ? "person" : "people"} signed until ${formatSigningDate(until)}`,
      )
    )
      setSelected([]);
  }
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
                { label: "Signed members", value: totals.signed, icon: Users },
                { label: "Volunteers", value: totals.volunteers, icon: Users },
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
              Add to Ministry
            </h2>
            <CardDescription>
              New people are listed as volunteers until you mark them as signed.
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
              Ministry List ({members.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search ministry list"
                placeholder="Search names…"
                className="pl-9"
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter by team"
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
          {visible.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {search || currentFilter !== "all"
                ? "No one matches your search or selected team."
                : "No one has been assigned yet."}
            </p>
          ) : (
            sections.map(section => {
              const selectable = section.id === "volunteers";
              return (
                <section key={section.id} aria-label={section.title}>
                  <div
                    className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg px-3 py-2 ${softAccent}`}
                  >
                    {selectable && section.members.length > 0 && (
                      <Checkbox
                        aria-label="Select all volunteers"
                        checked={
                          selectedVolunteers.length === volunteers.length
                            ? true
                            : selectedVolunteers.length > 0
                              ? "indeterminate"
                              : false
                        }
                        disabled={isSaving}
                        onCheckedChange={checked =>
                          setSelected(
                            checked === true ? volunteers.map(m => m.id) : [],
                          )
                        }
                      />
                    )}
                    <h3 className="text-sm font-medium">
                      {section.title} ({section.members.length})
                      <span className="ml-2 text-xs font-normal opacity-80">
                        {section.hint}
                      </span>
                    </h3>
                    {selectable && selectedVolunteers.length > 0 && (
                      <div className="ml-auto flex flex-wrap gap-2">
                        {getSigningOptions().map((until, index) => (
                          <Button
                            key={until}
                            size="sm"
                            variant={index === 0 ? "accent" : "outline"}
                            className={index === 0 ? "" : "text-foreground"}
                            disabled={isSaving}
                            onClick={() => void signSelected(until)}
                          >
                            Sign {selectedVolunteers.length} until{" "}
                            {formatSigningDate(until)}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  {section.members.length === 0 && (
                    <p className="px-3 py-4 text-sm text-muted-foreground">
                      {section.empty}
                    </p>
                  )}
                  <ul className="divide-y">
                    {section.members.map(member => {
                      const name = member.person?.name ?? "Unknown person";
                      return (
                        <li
                          key={member.id}
                          className="flex flex-wrap items-center gap-3 px-3 py-3"
                        >
                          {selectable && (
                            <Checkbox
                              aria-label={`Select ${name}`}
                              checked={selected.includes(member.id)}
                              disabled={isSaving}
                              onCheckedChange={checked =>
                                setSelected(current =>
                                  checked === true
                                    ? [...current, member.id]
                                    : current.filter(id => id !== member.id),
                                )
                              }
                            />
                          )}
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-foreground text-sm text-background">
                            {member.person?.name?.charAt(0) ?? "?"}
                          </span>
                          <div className="min-w-32 flex-1">
                            <p className="break-words text-sm font-medium">
                              {name}
                            </p>
                            <p className="break-words text-xs text-muted-foreground">
                              {[
                                member.person &&
                                  getMembershipDisplayLabel(
                                    member.person.membershipType,
                                  ),
                                member.team || member.serviceRole
                                  ? formatMinistryAssignmentLabel(member)
                                  : "No team assigned",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          </div>
                          <div className="flex max-w-full items-center gap-1">
                            <MinistrySigningMenu
                              member={member}
                              personName={name}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Edit assignment for ${name}`}
                              disabled={isSaving}
                              onClick={() => setEditing(member)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-destructive"
                              aria-label={`Remove ${name} from ministry`}
                              disabled={isSaving}
                              onClick={() =>
                                void removeWorkMinistryMemberById(member.id)
                              }
                            >
                              <X />
                            </Button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })
          )}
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
