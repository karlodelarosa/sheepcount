"use client";

import type { MinistrySigning } from "@/lib/ministry-signing";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "sonner";
import { useTenant } from "@/app/providers/tenant-provider";
import { createClient } from "@/lib/supabase/client";
import { getOrganizationId } from "@/lib/supabase/tenant";
import {
  addCellGroupMember,
  createCellGroup,
  fetchCellGroupMembers,
  fetchCellGroups,
  removeCellGroupMember,
  updateCellGroup,
  updateCellGroupLeader,
  type CellGroup,
  type CellGroupMember,
  type CreateCellGroupInput,
  type UpdateCellGroupInput,
} from "@/lib/supabase/cell-groups";
import {
  fetchCellGroupLeadershipRoster,
  searchCellGroupLeaderCandidates,
  setCellGroupLeaderApprovals,
  type CellGroupLeaderApprovalResult,
  type CellGroupLeaderCandidate,
  type CellGroupLeadershipRosterEntry,
} from "@/lib/supabase/cell-group-leaders";
import {
  fetchCellGroupSessions,
  recordCellGroupAttendance,
  type CellGroupSession,
  type RecordCellGroupAttendanceInput,
} from "@/lib/supabase/cell-group-attendance";
import {
  addLifeGroupMember,
  createLifeGroup,
  fetchLifeGroupMembers,
  fetchLifeGroups,
  removeLifeGroupMember,
  updateLifeGroup,
  type CreateLifeGroupInput,
  type LifeGroup,
  type LifeGroupMember,
  type UpdateLifeGroupInput,
} from "@/lib/supabase/life-groups";
import {
  fetchLifeGroupSessions,
  recordLifeGroupAttendance,
  type LifeGroupSession,
} from "@/lib/supabase/life-group-attendance";
import {
  addWorkMinistryMember,
  addWorkMinistryTeamRole,
  createWorkMinistry,
  createWorkMinistryTeam,
  deleteWorkMinistry,
  deleteWorkMinistryTeam,
  fetchWorkMinistries,
  fetchWorkMinistryMembers,
  fetchWorkMinistryTeamRoles,
  fetchWorkMinistryTeams,
  removeWorkMinistryMember,
  removeWorkMinistryTeamRole,
  updateWorkMinistry,
  updateMinistrySigning,
  updateWorkMinistryMember,
  updateWorkMinistryTeam,
  updateWorkMinistryTeamRole,
  type UpdateWorkMinistryInput,
  type UpdateWorkMinistryTeamRoleInput,
  type CreateWorkMinistryInput,
  type CreateWorkMinistryTeamInput,
  type WorkMinistry,
  type WorkMinistryMember,
  type WorkMinistryTeam,
  type WorkMinistryTeamRole,
} from "@/lib/supabase/work-ministries";

type GroupsMinistryContextValue = {
  lifeGroups: LifeGroup[];
  lifeGroupMembers: LifeGroupMember[];
  lifeGroupSessions: LifeGroupSession[];
  workMinistries: WorkMinistry[];
  workMinistryTeams: WorkMinistryTeam[];
  workMinistryTeamRoles: WorkMinistryTeamRole[];
  workMinistryMembers: WorkMinistryMember[];
  cellGroups: CellGroup[];
  cellGroupMembers: CellGroupMember[];
  cellGroupSessions: CellGroupSession[];
  cellGroupLeaders: CellGroupLeadershipRosterEntry[];
  hydrated: boolean;
  isSaving: boolean;
  refreshGroupsMinistry: () => Promise<void>;
  addLifeGroup: (input: CreateLifeGroupInput) => Promise<LifeGroup | null>;
  updateLifeGroupById: (
    lifeGroupId: string,
    input: UpdateLifeGroupInput,
  ) => Promise<LifeGroup | null>;
  assignLifeGroupMember: (
    lifeGroupId: string,
    personId: string,
  ) => Promise<LifeGroupMember | null>;
  removeLifeGroupMemberById: (membershipId: string) => Promise<boolean>;
  recordLifeGroupAttendance: (input: {
    lifeGroupId: string;
    date: string;
    personIds: string[];
    notes?: string;
  }) => Promise<boolean>;
  getLifeGroupSessions: (lifeGroupId: string) => LifeGroupSession[];
  assignWorkMinistryMember: (
    ministryId: string,
    personId: string,
    role: string,
    options?: { teamId?: string | null; serviceRole?: string },
  ) => Promise<WorkMinistryMember | null>;
  updateWorkMinistryMemberById: (
    membershipId: string,
    updates: {
      role?: string;
      teamId?: string | null;
      serviceRole?: string;
    },
  ) => Promise<WorkMinistryMember | null>;
  saveMinistrySigning: (
    entries: { membershipIds: string[]; signing: MinistrySigning }[],
  ) => Promise<boolean>;
  removeWorkMinistryMemberById: (membershipId: string) => Promise<boolean>;
  addWorkMinistry: (
    input: CreateWorkMinistryInput,
  ) => Promise<WorkMinistry | null>;
  updateWorkMinistryById: (
    ministryId: string,
    input: UpdateWorkMinistryInput,
  ) => Promise<WorkMinistry | null>;
  updateTeamRoleOption: (
    roleId: string,
    input: UpdateWorkMinistryTeamRoleInput,
  ) => Promise<WorkMinistryTeamRole | null>;
  assignWorkMinistryHead: (
    ministryId: string,
    personId: string | null,
  ) => Promise<WorkMinistry | null>;
  removeWorkMinistryById: (ministryId: string) => Promise<boolean>;
  addWorkMinistryTeam: (
    ministryId: string,
    input: CreateWorkMinistryTeamInput,
  ) => Promise<WorkMinistryTeam | null>;
  updateWorkMinistryTeamById: (
    teamId: string,
    input: Partial<CreateWorkMinistryTeamInput>,
  ) => Promise<WorkMinistryTeam | null>;
  removeWorkMinistryTeamById: (teamId: string) => Promise<boolean>;
  addTeamRoleOption: (
    teamId: string,
    name: string,
    description?: string,
  ) => Promise<WorkMinistryTeamRole | null>;
  removeTeamRoleOption: (roleId: string) => Promise<boolean>;
  getMinistryTeams: (ministryId: string) => WorkMinistryTeam[];
  getTeamRoleOptions: (teamId: string) => WorkMinistryTeamRole[];
  addCellGroup: (input: CreateCellGroupInput) => Promise<CellGroup | null>;
  updateCellGroupById: (
    cellGroupId: string,
    input: UpdateCellGroupInput,
  ) => Promise<CellGroup | null>;
  assignCellGroupMember: (
    cellGroupId: string,
    personId: string,
    role?: "Leader" | "Member",
  ) => Promise<CellGroupMember | null>;
  assignCellGroupLeader: (
    cellGroupId: string,
    leaderPersonId: string,
  ) => Promise<CellGroup | null>;
  assignCellGroupLeaders: (
    personIds: string[],
  ) => Promise<CellGroupLeaderApprovalResult[]>;
  revokeCellGroupLeader: (
    personId: string,
  ) => Promise<CellGroupLeaderApprovalResult[]>;
  searchCellGroupLeaderCandidates: (
    query: string,
  ) => Promise<CellGroupLeaderCandidate[]>;
  removeCellGroupMemberById: (membershipId: string) => Promise<boolean>;
  recordCellGroupAttendance: (
    input: RecordCellGroupAttendanceInput,
  ) => Promise<boolean>;
  getPersonMinistries: (personId: string) => (WorkMinistryMember & {
    ministry?: WorkMinistry;
    team?: WorkMinistryTeam;
  })[];
  getPersonLifeGroups: (
    personId: string,
  ) => (LifeGroupMember & { group?: LifeGroup })[];
  getPersonCellGroup: (
    personId: string,
  ) => (CellGroupMember & { group?: CellGroup }) | undefined;
};

const GroupsMinistryContext = createContext<GroupsMinistryContextValue | null>(
  null,
);

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return "Something went wrong. Please try again.";
}

export function GroupsMinistryProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { tenant, isLoading: tenantLoading } = useTenant();
  const supabase = useMemo(() => createClient(), []);
  const organizationId = getOrganizationId(tenant);

  const [lifeGroups, setLifeGroups] = useState<LifeGroup[]>([]);
  const [lifeGroupMembers, setLifeGroupMembers] = useState<LifeGroupMember[]>(
    [],
  );
  const [lifeGroupSessions, setLifeGroupSessions] = useState<
    LifeGroupSession[]
  >([]);
  const [workMinistries, setWorkMinistries] = useState<WorkMinistry[]>([]);
  const [workMinistryTeams, setWorkMinistryTeams] = useState<
    WorkMinistryTeam[]
  >([]);
  const [workMinistryTeamRoles, setWorkMinistryTeamRoles] = useState<
    WorkMinistryTeamRole[]
  >([]);
  const [workMinistryMembers, setWorkMinistryMembers] = useState<
    WorkMinistryMember[]
  >([]);
  const [cellGroups, setCellGroups] = useState<CellGroup[]>([]);
  const [cellGroupMembers, setCellGroupMembers] = useState<CellGroupMember[]>(
    [],
  );
  const [cellGroupSessions, setCellGroupSessions] = useState<
    CellGroupSession[]
  >([]);
  const [cellGroupLeaders, setCellGroupLeaders] = useState<
    CellGroupLeadershipRosterEntry[]
  >([]);
  const [hydrated, setHydrated] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const refreshGroupsMinistry = useCallback(async () => {
    if (!organizationId) {
      setLifeGroups([]);
      setLifeGroupMembers([]);
      setLifeGroupSessions([]);
      setWorkMinistries([]);
      setWorkMinistryTeams([]);
      setWorkMinistryTeamRoles([]);
      setWorkMinistryMembers([]);
      setCellGroups([]);
      setCellGroupMembers([]);
      setCellGroupSessions([]);
      setCellGroupLeaders([]);
      setHydrated(!tenantLoading);
      return;
    }

    try {
      const [
        groups,
        groupMembers,
        groupSessions,
        ministries,
        ministryTeams,
        ministryTeamRoles,
        ministryMembers,
        cells,
        cellMembers,
        cellSessions,
        cellLeaders,
      ] = await Promise.all([
        fetchLifeGroups(supabase, organizationId),
        fetchLifeGroupMembers(supabase, organizationId),
        fetchLifeGroupSessions(supabase, organizationId),
        fetchWorkMinistries(supabase, organizationId),
        fetchWorkMinistryTeams(supabase, organizationId),
        fetchWorkMinistryTeamRoles(supabase, organizationId),
        fetchWorkMinistryMembers(supabase, organizationId),
        fetchCellGroups(supabase, organizationId),
        fetchCellGroupMembers(supabase, organizationId),
        fetchCellGroupSessions(supabase, organizationId),
        tenant?.profile.role === "admin"
          ? fetchCellGroupLeadershipRoster(supabase, organizationId)
          : Promise.resolve([]),
      ]);

      setLifeGroups(groups);
      setLifeGroupMembers(groupMembers);
      setLifeGroupSessions(groupSessions);
      setWorkMinistries(ministries);
      setWorkMinistryTeams(ministryTeams);
      setWorkMinistryTeamRoles(ministryTeamRoles);
      setWorkMinistryMembers(ministryMembers);
      setCellGroups(cells);
      setCellGroupMembers(cellMembers);
      setCellGroupSessions(cellSessions);
      setCellGroupLeaders(cellLeaders);
    } catch (error) {
      toast.error("Failed to load groups and ministries", {
        description: getErrorMessage(error),
      });
    } finally {
      setHydrated(true);
    }
  }, [organizationId, supabase, tenant?.profile.role, tenantLoading]);

  useEffect(() => {
    if (tenantLoading) return;
    void refreshGroupsMinistry();
  }, [refreshGroupsMinistry, tenantLoading]);

  const addLifeGroup = useCallback(
    async (input: CreateLifeGroupInput): Promise<LifeGroup | null> => {
      if (!organizationId) {
        toast.error("No organization found");
        return null;
      }

      setIsSaving(true);
      try {
        const group = await createLifeGroup(supabase, organizationId, input);
        await refreshGroupsMinistry();
        toast.success("Life group created", {
          description: `${group.name} was added.`,
        });
        return group;
      } catch (error) {
        toast.error("Failed to create life group", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const updateLifeGroupById = useCallback(
    async (
      lifeGroupId: string,
      input: UpdateLifeGroupInput,
    ): Promise<LifeGroup | null> => {
      setIsSaving(true);
      try {
        const group = await updateLifeGroup(supabase, lifeGroupId, input);
        await refreshGroupsMinistry();
        toast.success("Life group updated");
        return group;
      } catch (error) {
        toast.error("Failed to update life group", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const assignLifeGroupMember = useCallback(
    async (
      lifeGroupId: string,
      personId: string,
    ): Promise<LifeGroupMember | null> => {
      setIsSaving(true);
      try {
        const member = await addLifeGroupMember(
          supabase,
          lifeGroupId,
          personId,
        );
        await refreshGroupsMinistry();
        toast.success("Member added to life group");
        return member;
      } catch (error) {
        toast.error("Failed to add member", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const removeLifeGroupMemberById = useCallback(
    async (membershipId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await removeLifeGroupMember(supabase, membershipId);
        await refreshGroupsMinistry();
        toast.success("Member removed from life group");
        return true;
      } catch (error) {
        toast.error("Failed to remove member", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const recordLifeGroupAttendanceHandler = useCallback(
    async (input: {
      lifeGroupId: string;
      date: string;
      personIds: string[];
      notes?: string;
    }): Promise<boolean> => {
      if (!organizationId) {
        toast.error("No organization found");
        return false;
      }

      setIsSaving(true);
      try {
        await recordLifeGroupAttendance(supabase, organizationId, input);
        await refreshGroupsMinistry();
        toast.success("Attendance recorded");
        return true;
      } catch (error) {
        toast.error("Failed to record attendance", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const getLifeGroupSessions = useCallback(
    (lifeGroupId: string) =>
      lifeGroupSessions.filter(s => s.lifeGroupId === lifeGroupId),
    [lifeGroupSessions],
  );

  const assignWorkMinistryMember = useCallback(
    async (
      ministryId: string,
      personId: string,
      role: string,
      options?: { teamId?: string | null; serviceRole?: string },
    ): Promise<WorkMinistryMember | null> => {
      setIsSaving(true);
      try {
        const member = await addWorkMinistryMember(
          supabase,
          ministryId,
          personId,
          role,
          options,
        );
        await refreshGroupsMinistry();
        toast.success("Assigned to ministry");
        return member;
      } catch (error) {
        toast.error("Failed to assign to ministry", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const updateWorkMinistryMemberById = useCallback(
    async (
      membershipId: string,
      updates: {
        role?: string;
        teamId?: string | null;
        serviceRole?: string;
      },
    ): Promise<WorkMinistryMember | null> => {
      setIsSaving(true);
      try {
        const member = await updateWorkMinistryMember(
          supabase,
          membershipId,
          updates,
        );
        await refreshGroupsMinistry();
        toast.success("Assignment updated");
        return member;
      } catch (error) {
        toast.error("Failed to update assignment", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const saveMinistrySigning = useCallback(
    async (
      entries: { membershipIds: string[]; signing: MinistrySigning }[],
    ): Promise<boolean> => {
      setIsSaving(true);
      try {
        await Promise.all(
          entries.map(({ membershipIds, signing }) =>
            updateMinistrySigning(supabase, membershipIds, signing),
          ),
        );
        return true;
      } catch (error) {
        toast.error("Failed to update signing", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        // Part of a group may have saved, so always show what is stored.
        await refreshGroupsMinistry();
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const addWorkMinistry = useCallback(
    async (input: CreateWorkMinistryInput): Promise<WorkMinistry | null> => {
      if (!organizationId) return null;
      setIsSaving(true);
      try {
        const ministry = await createWorkMinistry(
          supabase,
          organizationId,
          input,
        );
        await refreshGroupsMinistry();
        toast.success("Ministry created", { description: ministry.name });
        return ministry;
      } catch (error) {
        toast.error("Failed to create ministry", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const updateWorkMinistryById = useCallback(
    async (
      ministryId: string,
      input: UpdateWorkMinistryInput,
    ): Promise<WorkMinistry | null> => {
      setIsSaving(true);
      try {
        const ministry = await updateWorkMinistry(supabase, ministryId, input);
        await refreshGroupsMinistry();
        toast.success("Ministry updated");
        return ministry;
      } catch (error) {
        toast.error("Failed to update ministry", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const updateTeamRoleOption = useCallback(
    async (
      roleId: string,
      input: UpdateWorkMinistryTeamRoleInput,
    ): Promise<WorkMinistryTeamRole | null> => {
      setIsSaving(true);
      try {
        const role = await updateWorkMinistryTeamRole(supabase, roleId, input);
        await refreshGroupsMinistry();
        toast.success("Role updated");
        return role;
      } catch (error) {
        toast.error("Failed to update role", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const assignWorkMinistryHead = useCallback(
    async (
      ministryId: string,
      personId: string | null,
    ): Promise<WorkMinistry | null> => {
      setIsSaving(true);
      try {
        const ministry = await updateWorkMinistry(supabase, ministryId, {
          headPersonId: personId,
        });
        await refreshGroupsMinistry();
        toast.success(
          personId ? "Ministry head assigned" : "Ministry head cleared",
        );
        return ministry;
      } catch (error) {
        toast.error("Failed to assign ministry head", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const removeWorkMinistryById = useCallback(
    async (ministryId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await deleteWorkMinistry(supabase, ministryId);
        await refreshGroupsMinistry();
        toast.success("Ministry removed");
        return true;
      } catch (error) {
        toast.error("Failed to remove ministry", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const addWorkMinistryTeam = useCallback(
    async (
      ministryId: string,
      input: CreateWorkMinistryTeamInput,
    ): Promise<WorkMinistryTeam | null> => {
      setIsSaving(true);
      try {
        const team = await createWorkMinistryTeam(supabase, ministryId, input);
        await refreshGroupsMinistry();
        toast.success("Team created", { description: team.name });
        return team;
      } catch (error) {
        toast.error("Failed to create team", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const updateWorkMinistryTeamById = useCallback(
    async (
      teamId: string,
      input: Partial<CreateWorkMinistryTeamInput>,
    ): Promise<WorkMinistryTeam | null> => {
      setIsSaving(true);
      try {
        const team = await updateWorkMinistryTeam(supabase, teamId, input);
        await refreshGroupsMinistry();
        toast.success("Team updated");
        return team;
      } catch (error) {
        toast.error("Failed to update team", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const removeWorkMinistryTeamById = useCallback(
    async (teamId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await deleteWorkMinistryTeam(supabase, teamId);
        await refreshGroupsMinistry();
        toast.success("Team removed");
        return true;
      } catch (error) {
        toast.error("Failed to remove team", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const addTeamRoleOption = useCallback(
    async (
      teamId: string,
      name: string,
      description = "",
    ): Promise<WorkMinistryTeamRole | null> => {
      setIsSaving(true);
      try {
        const role = await addWorkMinistryTeamRole(
          supabase,
          teamId,
          name,
          0,
          description,
        );
        await refreshGroupsMinistry();
        return role;
      } catch (error) {
        toast.error("Failed to add role option", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const removeTeamRoleOption = useCallback(
    async (roleId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await removeWorkMinistryTeamRole(supabase, roleId);
        await refreshGroupsMinistry();
        return true;
      } catch (error) {
        toast.error("Failed to remove role option", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const getMinistryTeams = useCallback(
    (ministryId: string) =>
      workMinistryTeams.filter(team => team.ministryId === ministryId),
    [workMinistryTeams],
  );

  const getTeamRoleOptions = useCallback(
    (teamId: string) =>
      workMinistryTeamRoles.filter(role => role.teamId === teamId),
    [workMinistryTeamRoles],
  );

  const removeWorkMinistryMemberById = useCallback(
    async (membershipId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await removeWorkMinistryMember(supabase, membershipId);
        await refreshGroupsMinistry();
        toast.success("Removed from ministry");
        return true;
      } catch (error) {
        toast.error("Failed to remove from ministry", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const addCellGroup = useCallback(
    async (input: CreateCellGroupInput): Promise<CellGroup | null> => {
      if (!organizationId) {
        toast.error("No organization found");
        return null;
      }

      setIsSaving(true);
      try {
        const group = await createCellGroup(supabase, organizationId, input);
        await refreshGroupsMinistry();
        toast.success("Cell group created", {
          description: `${group.name} was added.`,
        });
        return group;
      } catch (error) {
        toast.error("Failed to create cell group", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const assignCellGroupMember = useCallback(
    async (
      cellGroupId: string,
      personId: string,
      role: "Leader" | "Member" = "Member",
    ): Promise<CellGroupMember | null> => {
      setIsSaving(true);
      try {
        const member = await addCellGroupMember(
          supabase,
          cellGroupId,
          personId,
          role,
          organizationId ?? undefined,
        );
        await refreshGroupsMinistry();
        toast.success("Member added to cell group");
        return member;
      } catch (error) {
        toast.error("Failed to add member", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const updateCellGroupById = useCallback(
    async (
      cellGroupId: string,
      input: UpdateCellGroupInput,
    ): Promise<CellGroup | null> => {
      if (!organizationId) return null;
      setIsSaving(true);
      try {
        const group = await updateCellGroup(
          supabase,
          organizationId,
          cellGroupId,
          input,
        );
        await refreshGroupsMinistry();
        toast.success("Cell group updated");
        return group;
      } catch (error) {
        toast.error("Failed to update cell group", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const assignCellGroupLeader = useCallback(
    async (
      cellGroupId: string,
      leaderPersonId: string,
    ): Promise<CellGroup | null> => {
      if (!organizationId) return null;

      setIsSaving(true);
      try {
        const group = await updateCellGroupLeader(
          supabase,
          organizationId,
          cellGroupId,
          leaderPersonId,
        );
        await refreshGroupsMinistry();
        toast.success("Cell group leader assigned");
        return group;
      } catch (error) {
        toast.error("Failed to assign leader", {
          description: getErrorMessage(error),
        });
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const assignCellGroupLeaders = useCallback(
    async (personIds: string[]): Promise<CellGroupLeaderApprovalResult[]> => {
      if (!organizationId) return [];
      setIsSaving(true);
      try {
        const results = await setCellGroupLeaderApprovals(
          supabase,
          organizationId,
          personIds,
          true,
        );
        await refreshGroupsMinistry();
        const succeeded = results.filter(result => result.ok).length;
        if (succeeded)
          toast.success(
            `${succeeded} leader${succeeded === 1 ? "" : "s"} assigned`,
          );
        return results;
      } catch (error) {
        toast.error("Failed to assign leaders", {
          description: getErrorMessage(error),
        });
        return [];
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const revokeCellGroupLeader = useCallback(
    async (personId: string): Promise<CellGroupLeaderApprovalResult[]> => {
      if (!organizationId) return [];
      setIsSaving(true);
      try {
        const results = await setCellGroupLeaderApprovals(
          supabase,
          organizationId,
          [personId],
          false,
        );
        if (results[0]?.ok) {
          await refreshGroupsMinistry();
          toast.success("Cell group leader status removed");
        } else if (results[0]?.message) {
          toast.error("Could not remove leader status", {
            description: results[0].message,
          });
        }
        return results;
      } catch (error) {
        toast.error("Could not remove leader status", {
          description: getErrorMessage(error),
        });
        return [];
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const searchCellGroupLeaders = useCallback(
    async (query: string) => {
      if (!organizationId) return [];
      return searchCellGroupLeaderCandidates(supabase, organizationId, query);
    },
    [organizationId, supabase],
  );

  const removeCellGroupMemberById = useCallback(
    async (membershipId: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        await removeCellGroupMember(supabase, membershipId);
        await refreshGroupsMinistry();
        toast.success("Member removed from cell group");
        return true;
      } catch (error) {
        toast.error("Failed to remove member", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshGroupsMinistry, supabase],
  );

  const recordCellGroupAttendanceHandler = useCallback(
    async (input: RecordCellGroupAttendanceInput): Promise<boolean> => {
      if (!organizationId) return false;
      setIsSaving(true);
      try {
        await recordCellGroupAttendance(supabase, organizationId, input);
        await refreshGroupsMinistry();
        return true;
      } catch (error) {
        toast.error("Failed to record cell group attendance", {
          description: getErrorMessage(error),
        });
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [organizationId, refreshGroupsMinistry, supabase],
  );

  const getPersonMinistries = useCallback(
    (personId: string) => {
      const memberships = workMinistryMembers
        .filter(a => a.personId === personId)
        .map(a => {
          const ministry = workMinistries.find(m => m.id === a.ministryId);
          const role =
            ministry?.headPersonId === personId && a.role === "Member"
              ? "Department Head"
              : a.role;
          return {
            ...a,
            role,
            ministry,
            team: workMinistryTeams.find(t => t.id === a.teamId),
          };
        });

      const memberMinistryIds = new Set(memberships.map(a => a.ministryId));

      const headAssignments = workMinistries
        .filter(
          ministry =>
            ministry.headPersonId === personId &&
            !memberMinistryIds.has(ministry.id),
        )
        .map(ministry => ({
          id: `head-${ministry.id}`,
          ministryId: ministry.id,
          personId,
          teamId: null,
          role: "Department Head",
          serviceRole: "",
          assignedDate: "",
          memberUntil: null,
          signedOn: null,
          notRenewed: false,
          servesWhenFree: false,
          ministry,
          team: undefined,
        }));

      return [...memberships, ...headAssignments];
    },
    [workMinistryMembers, workMinistries, workMinistryTeams],
  );

  const getPersonLifeGroups = useCallback(
    (personId: string) =>
      lifeGroupMembers
        .filter(m => m.personId === personId)
        .map(m => ({
          ...m,
          group: lifeGroups.find(g => g.id === m.lifeGroupId),
        })),
    [lifeGroupMembers, lifeGroups],
  );

  const getPersonCellGroup = useCallback(
    (personId: string) => {
      const membership = cellGroupMembers.find(m => m.personId === personId);
      if (!membership) return undefined;
      return {
        ...membership,
        group: cellGroups.find(g => g.id === membership.cellGroupId),
      };
    },
    [cellGroupMembers, cellGroups],
  );

  return (
    <GroupsMinistryContext.Provider
      value={{
        lifeGroups,
        lifeGroupMembers,
        lifeGroupSessions,
        workMinistries,
        workMinistryTeams,
        workMinistryTeamRoles,
        workMinistryMembers,
        cellGroups,
        cellGroupMembers,
        cellGroupSessions,
        cellGroupLeaders,
        hydrated,
        isSaving,
        refreshGroupsMinistry,
        addLifeGroup,
        updateLifeGroupById,
        assignLifeGroupMember,
        removeLifeGroupMemberById,
        recordLifeGroupAttendance: recordLifeGroupAttendanceHandler,
        getLifeGroupSessions,
        assignWorkMinistryMember,
        updateWorkMinistryMemberById,
        saveMinistrySigning,
        removeWorkMinistryMemberById,
        addWorkMinistry,
        updateWorkMinistryById,
        updateTeamRoleOption,
        assignWorkMinistryHead,
        removeWorkMinistryById,
        addWorkMinistryTeam,
        updateWorkMinistryTeamById,
        removeWorkMinistryTeamById,
        addTeamRoleOption,
        removeTeamRoleOption,
        getMinistryTeams,
        getTeamRoleOptions,
        addCellGroup,
        updateCellGroupById,
        assignCellGroupMember,
        assignCellGroupLeader,
        assignCellGroupLeaders,
        revokeCellGroupLeader,
        searchCellGroupLeaderCandidates: searchCellGroupLeaders,
        removeCellGroupMemberById,
        recordCellGroupAttendance: recordCellGroupAttendanceHandler,
        getPersonMinistries,
        getPersonLifeGroups,
        getPersonCellGroup,
      }}
    >
      {children}
    </GroupsMinistryContext.Provider>
  );
}

export function useGroupsMinistry() {
  const ctx = useContext(GroupsMinistryContext);
  if (!ctx) {
    throw new Error(
      "useGroupsMinistry must be used within a GroupsMinistryProvider",
    );
  }
  return ctx;
}
