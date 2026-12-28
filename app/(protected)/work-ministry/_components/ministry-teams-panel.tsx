"use client";

import { useState } from "react";
import { Layers, Pencil, Plus, Trash2, UserRound, Users } from "lucide-react";
import { PersonSelect } from "@/components/person-select";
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
import { Textarea } from "@/components/ui/textarea";
import { useReturnFocus } from "../_lib/use-return-focus";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import { usePeople } from "@/lib/people";
import type { WorkMinistryTeam } from "@/lib/supabase/work-ministries";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

function TeamEditor({
  ministryId,
  team,
  onClose,
}: {
  ministryId: string;
  team: WorkMinistryTeam | null;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  const { people } = usePeople();
  const {
    addWorkMinistryTeam,
    updateWorkMinistryTeamById,
    getMinistryTeams,
    isSaving,
  } = useGroupsMinistry();
  const [name, setName] = useState(team?.name ?? "");
  const [description, setDescription] = useState(team?.description ?? "");
  const [headPersonId, setHeadPersonId] = useState(team?.headPersonId ?? "");
  const [error, setError] = useState("");
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || isSaving) return;
    setError("");
    const input = { name, description, headPersonId: headPersonId || null };
    const result = team
      ? await updateWorkMinistryTeamById(team.id, input)
      : await addWorkMinistryTeam(ministryId, {
          ...input,
          sortOrder: getMinistryTeams(ministryId).length + 1,
        });
    if (result) onClose();
    else
      setError(
        "Unable to save this team. Check the name is unique within the ministry and try again.",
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
          <DialogTitle>{team ? "Edit Team" : "Add Team"}</DialogTitle>
          <DialogDescription>
            Describe the team and optionally choose who leads it.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="team-name">Team Name</Label>
            <Input
              id="team-name"
              required
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={isSaving}
              placeholder="e.g. Musicians"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="team-description">Description (optional)</Label>
            <Textarea
              id="team-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={isSaving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="team-head-person">Team Head (optional)</Label>
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <PersonSelect
                  id="team-head-person"
                  people={people}
                  value={headPersonId}
                  onValueChange={setHeadPersonId}
                  placeholder="Choose a person"
                  disabled={isSaving}
                />
              </div>
              {headPersonId && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => setHeadPersonId("")}
                >
                  Clear
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Selecting a head does not add them as a team member.
            </p>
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
              {isSaving ? "Saving…" : team ? "Save Changes" : "Create Team"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function MinistryTeamsPanel({
  ministryId,
  onManageRoles,
}: {
  ministryId: string;
  onManageRoles: (teamId: string) => void;
}) {
  const {
    getMinistryTeams,
    getTeamRoleOptions,
    workMinistryMembers,
    removeWorkMinistryTeamById,
    isSaving,
  } = useGroupsMinistry();
  const { people } = usePeople();
  const teams = getMinistryTeams(ministryId);
  const [editing, setEditing] = useState<WorkMinistryTeam | "new" | null>(null);
  const [removing, setRemoving] = useState<WorkMinistryTeam | null>(null);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Teams ({teams.length})</h2>
          <p className="text-sm text-muted-foreground">
            Organize the teams serving within this ministry.
          </p>
        </div>
        <Button
          variant="accent"
          onClick={() => setEditing("new")}
          disabled={isSaving}
        >
          <Plus />
          Add Team
        </Button>
      </div>
      {teams.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          <Layers className="mx-auto mb-3 size-7 text-muted-foreground" />
          <h3 className="font-semibold">Set up your first team</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create a team, then define the roles its members can serve in.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => setEditing("new")}
          >
            Create Team
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {teams.map(team => {
            const members = workMinistryMembers.filter(
              member =>
                member.ministryId === ministryId && member.teamId === team.id,
            );
            const roles = getTeamRoleOptions(team.id);
            const head = people.find(person => person.id === team.headPersonId);
            return (
              <Card key={team.id} className="min-w-0 bg-card shadow-sm">
                <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-base font-semibold">
                      {team.name}
                    </h3>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">
                      {team.description || "No description yet."}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${team.name}`}
                      onClick={() => setEditing(team)}
                      disabled={isSaving}
                    >
                      <Pencil />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-destructive"
                      aria-label={`Remove ${team.name}`}
                      onClick={() => setRemoving(team)}
                      disabled={isSaving}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-2">
                      <UserRound className="size-4" />
                      Head: {head?.name ?? "Not assigned"}
                    </span>
                    <span className="flex items-center gap-2">
                      <Users className="size-4" />
                      {members.length} members
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {roles.length ? (
                      roles.map(role => (
                        <Badge
                          key={role.id}
                          variant="secondary"
                          className="max-w-full break-words whitespace-normal"
                        >
                          {role.name}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No roles configured yet.
                      </p>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onManageRoles(team.id)}
                  >
                    Manage Roles ({roles.length})
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {editing && (
        <TeamEditor
          ministryId={ministryId}
          team={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDeleteDialog
        open={!!removing}
        onOpenChange={open => {
          if (!open && !isSaving) setRemoving(null);
        }}
        title="Remove Team"
        description={`Remove "${removing?.name}" and its configured roles? Members stay in the ministry and become unassigned to a team.`}
        confirmLabel="Remove Team"
        isLoading={isSaving}
        onConfirm={async () => {
          if (removing && (await removeWorkMinistryTeamById(removing.id)))
            setRemoving(null);
        }}
      />
    </div>
  );
}
