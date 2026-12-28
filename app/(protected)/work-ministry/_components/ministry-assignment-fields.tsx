"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  WorkMinistryTeam,
  WorkMinistryTeamRole,
} from "@/lib/supabase/work-ministries";
import { MINISTRY_LEADERSHIP_ROLES } from "@/lib/work-ministry-assignment";

export function MinistryAssignmentFields({
  teams,
  roles,
  teamId,
  serviceRole,
  leadershipRole,
  onTeamChange,
  onServiceRoleChange,
  onLeadershipRoleChange,
  disabled = false,
}: {
  teams: WorkMinistryTeam[];
  roles: WorkMinistryTeamRole[];
  teamId: string;
  serviceRole: string;
  leadershipRole: string;
  onTeamChange: (id: string) => void;
  onServiceRoleChange: (name: string) => void;
  onLeadershipRoleChange: (role: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const options = roles.filter(role => role.teamId === teamId);
  const validRole = options.some(role => role.name === serviceRole)
    ? serviceRole
    : "";
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Label htmlFor={`${id}-team`}>Team</Label>
          <Select
            value={teams.some(team => team.id === teamId) ? teamId : ""}
            onValueChange={onTeamChange}
            disabled={disabled || teams.length === 0}
          >
            <SelectTrigger id={`${id}-team`}>
              <SelectValue placeholder="Select team" />
            </SelectTrigger>
            <SelectContent>
              {teams.map(team => (
                <SelectItem key={team.id} value={team.id}>
                  {team.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="min-w-0 space-y-2">
          <Label htmlFor={`${id}-service-role`}>Service Role</Label>
          <Select
            value={validRole}
            onValueChange={onServiceRoleChange}
            disabled={disabled || !teamId || options.length === 0}
          >
            <SelectTrigger id={`${id}-service-role`}>
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {options.map(role => (
                <SelectItem key={role.id} value={role.name}>
                  {role.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-leadership`}>
          Leadership Role{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Select
          value={leadershipRole || "Member"}
          onValueChange={onLeadershipRoleChange}
          disabled={disabled}
        >
          <SelectTrigger id={`${id}-leadership`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MINISTRY_LEADERSHIP_ROLES.map(role => (
              <SelectItem key={role} value={role}>
                {role}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  );
}
