"use client";

import { useState } from "react";
import Link from "next/link";
import { Award } from "lucide-react";
import { useReturnFocus } from "@/app/(protected)/work-ministry/_lib/use-return-focus";
import { MinistryAssignmentFields } from "@/app/(protected)/work-ministry/_components/ministry-assignment-fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  WorkMinistry,
  WorkMinistryMember,
  WorkMinistryTeam,
  WorkMinistryTeamRole,
} from "@/lib/supabase/work-ministries";
import { isConfiguredMinistryAssignment } from "@/lib/work-ministry-assignment";

interface AssignMinistryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personName: string;
  ministries: WorkMinistry[];
  teams: WorkMinistryTeam[];
  teamRoles: WorkMinistryTeamRole[];
  assignedMinistryIds: string[];
  onAssign: (
    ministryId: string,
    role: string,
    options: { teamId: string; serviceRole: string },
  ) => Promise<WorkMinistryMember | null>;
}

export function AssignMinistryDialog({
  open,
  onOpenChange,
  personName,
  ministries,
  teams,
  teamRoles,
  assignedMinistryIds,
  onAssign,
}: AssignMinistryDialogProps) {
  const returnFocus = useReturnFocus();
  const [ministryId, setMinistryId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [serviceRole, setServiceRole] = useState("");
  const [role, setRole] = useState("Member");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const available = ministries.filter(
    ministry => !assignedMinistryIds.includes(ministry.id),
  );
  const ministryTeams = teams.filter(team => team.ministryId === ministryId);
  const valid =
    available.some(ministry => ministry.id === ministryId) &&
    isConfiguredMinistryAssignment(
      ministryId,
      teamId,
      serviceRole,
      ministryTeams,
      teamRoles,
    );
  const needsSetup =
    ministryId &&
    (!ministryTeams.length ||
      (teamId && !teamRoles.some(option => option.teamId === teamId)) ||
      !teamRoles.some(option =>
        ministryTeams.some(team => team.id === option.teamId),
      ));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError("");
    try {
      if (await onAssign(ministryId, role, { teamId, serviceRole })) {
        setMinistryId("");
        setTeamId("");
        setServiceRole("");
        setRole("Member");
        onOpenChange(false);
      } else setError("Unable to assign this person. Please try again.");
    } catch {
      setError("Unable to assign this person. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!saving) onOpenChange(value);
      }}
    >
      <DialogContent
        onCloseAutoFocus={returnFocus}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Award className="size-5" />
            Assign to Ministry
          </DialogTitle>
          <DialogDescription>
            Assign {personName} to a team and a configured service role.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="assign-ministry">Ministry</Label>
            <Select
              value={
                available.some(ministry => ministry.id === ministryId)
                  ? ministryId
                  : ""
              }
              onValueChange={value => {
                setMinistryId(value);
                setTeamId("");
                setServiceRole("");
                setError("");
              }}
              disabled={saving || !available.length}
            >
              <SelectTrigger id="assign-ministry">
                <SelectValue
                  placeholder={
                    available.length
                      ? "Select ministry"
                      : "All ministries assigned"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {available.map(ministry => (
                  <SelectItem key={ministry.id} value={ministry.id}>
                    {ministry.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <MinistryAssignmentFields
            teams={ministryTeams}
            roles={teamRoles}
            teamId={teamId}
            serviceRole={serviceRole}
            leadershipRole={role}
            onTeamChange={value => {
              setTeamId(value);
              setServiceRole("");
            }}
            onServiceRoleChange={setServiceRole}
            onLeadershipRoleChange={setRole}
            disabled={saving}
          />
          {needsSetup && (
            <p className="text-sm text-muted-foreground">
              Set up teams and roles before assigning members.{" "}
              <Link
                className="font-medium text-[var(--accent-color-strong)] underline dark:text-[var(--accent-color)]"
                href={`/work-ministry/${ministryId}?tab=${ministryTeams.length ? "roles" : "teams"}`}
              >
                Open Ministry Setup
              </Link>
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="accent" disabled={!valid || saving}>
              {saving ? "Assigning…" : "Assign"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
