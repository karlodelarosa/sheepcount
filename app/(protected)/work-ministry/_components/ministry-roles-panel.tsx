"use client";

import { useState } from "react";
import { Award, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useReturnFocus } from "../_lib/use-return-focus";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import type {
  WorkMinistryTeam,
  WorkMinistryTeamRole,
} from "@/lib/supabase/work-ministries";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

function RoleEditor({
  role,
  onClose,
}: {
  role: WorkMinistryTeamRole;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  const { updateTeamRoleOption, isSaving } = useGroupsMinistry();
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || isSaving) return;
    setError("");
    if (await updateTeamRoleOption(role.id, { name, description })) onClose();
    else
      setError(
        "Unable to save this role. Check the name is unique within the team and try again.",
      );
  }
  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={returnFocus}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Edit Role</DialogTitle>
          <DialogDescription>
            Renaming this role also updates its existing member assignments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="role-name">Role Name</Label>
            <Input
              id="role-name"
              required
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={isSaving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="role-description">Description (optional)</Label>
            <Textarea
              id="role-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={isSaving}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function TeamRoles({ team }: { team: WorkMinistryTeam }) {
  const {
    getTeamRoleOptions,
    workMinistryMembers,
    addTeamRoleOption,
    removeTeamRoleOption,
    isSaving,
  } = useGroupsMinistry();
  const roles = getTeamRoleOptions(team.id);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<WorkMinistryTeamRole | null>(null);
  const [removing, setRemoving] = useState<WorkMinistryTeamRole | null>(null);
  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || isSaving) return;
    setError("");
    if (await addTeamRoleOption(team.id, name, description)) {
      setName("");
      setDescription("");
    } else
      setError(
        "Unable to add this role. Check the name is unique within the team and try again.",
      );
  }
  return (
    <Card className="bg-card shadow-sm">
      <CardHeader className="pb-3">
        <h3 className="flex flex-wrap items-center gap-2 break-words text-base font-semibold">
          {team.name}
          <Badge variant="secondary">{roles.length}</Badge>
        </h3>
      </CardHeader>
      <CardContent className="space-y-4">
        {roles.length ? (
          <ul className="divide-y">
            {roles.map(role => {
              const count = workMinistryMembers.filter(
                member =>
                  member.ministryId === team.ministryId &&
                  member.teamId === team.id &&
                  member.serviceRole === role.name,
              ).length;
              return (
                <li
                  key={role.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">{role.name}</p>
                    {role.description && (
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                        {role.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {count
                        ? `${count} assigned · Reassign members before removing this role.`
                        : "No members assigned"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${role.name} in ${team.name}`}
                      disabled={isSaving}
                      onClick={() => setEditing(role)}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Remove ${role.name} from ${team.name}`}
                      disabled={isSaving || count > 0}
                      onClick={() => setRemoving(role)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            No roles yet. Add the first role for this team below.
          </p>
        )}
        <form
          onSubmit={add}
          className="space-y-3 rounded-lg border border-dashed p-3"
        >
          <Label htmlFor={`new-role-${team.id}`}>Add Role</Label>
          <div className="flex gap-2">
            <Input
              id={`new-role-${team.id}`}
              placeholder="e.g. Musician"
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={isSaving}
            />
            <Button
              type="submit"
              variant="accent"
              disabled={isSaving || !name.trim()}
            >
              <Plus />
              <span>Add</span>
            </Button>
          </div>
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Description (optional)
            </summary>
            <Textarea
              aria-label={`Description for new role in ${team.name}`}
              className="mt-2"
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={isSaving}
            />
          </details>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
        {editing && (
          <RoleEditor role={editing} onClose={() => setEditing(null)} />
        )}
        <ConfirmDeleteDialog
          open={!!removing}
          onOpenChange={open => {
            if (!open && !isSaving) setRemoving(null);
          }}
          title="Remove Role"
          description={`Remove "${removing?.name}" from ${team.name}?`}
          confirmLabel="Remove Role"
          isLoading={isSaving}
          onConfirm={async () => {
            if (removing && (await removeTeamRoleOption(removing.id)))
              setRemoving(null);
          }}
        />
      </CardContent>
    </Card>
  );
}

export function MinistryRolesPanel({
  ministryId,
  teamFilter,
  onTeamFilterChange,
  onSetupTeams,
}: {
  ministryId: string;
  teamFilter: string;
  onTeamFilterChange: (teamId: string) => void;
  onSetupTeams: () => void;
}) {
  const { getMinistryTeams } = useGroupsMinistry();
  const teams = getMinistryTeams(ministryId);
  const selected = teams.some(team => team.id === teamFilter)
    ? teamFilter
    : "all";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Team Roles</h2>
          <p className="text-sm text-muted-foreground">
            Define the service roles available within each team.
          </p>
        </div>
        {teams.length > 0 && (
          <Select value={selected} onValueChange={onTeamFilterChange}>
            <SelectTrigger
              aria-label="Filter roles by team"
              className="w-full sm:w-60"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All teams</SelectItem>
              {teams.map(team => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>
      {teams.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <Award className="mx-auto mb-3 size-7 text-muted-foreground" />
          <h3 className="font-semibold">Roles belong to a team</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a team first, then add the roles its members will serve in.
          </p>
          <Button variant="outline" className="mt-4" onClick={onSetupTeams}>
            Set Up Teams
          </Button>
        </div>
      ) : (
        teams
          .filter(team => selected === "all" || team.id === selected)
          .map(team => <TeamRoles key={team.id} team={team} />)
      )}
    </div>
  );
}
