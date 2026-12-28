import type {
  WorkMinistryTeam,
  WorkMinistryTeamRole,
} from "@/lib/supabase/work-ministries";

export const MINISTRY_LEADERSHIP_ROLES = [
  "Team Lead",
  "Coordinator",
  "Member",
  "Assistant",
] as const;

export function isConfiguredMinistryAssignment(
  ministryId: string,
  teamId: string,
  serviceRole: string,
  teams: Pick<WorkMinistryTeam, "id" | "ministryId">[],
  roles: Pick<WorkMinistryTeamRole, "teamId" | "name">[],
): boolean {
  return (
    teams.some(team => team.id === teamId && team.ministryId === ministryId) &&
    roles.some(role => role.teamId === teamId && role.name === serviceRole)
  );
}
