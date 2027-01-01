"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  GraduationCap,
  Sparkles,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { PersonProfileDetails } from "@/lib/supabase/person-profile";
import type { Person, PersonGender } from "@/lib/people";
import type { Household } from "@/lib/people";
import type {
  WorkMinistry,
  WorkMinistryMember,
  WorkMinistryTeam,
} from "@/lib/supabase/work-ministries";
import {
  getMinistrySigningStatus,
  MINISTRY_SIGNING_COLORS,
  MINISTRY_SIGNING_LABELS,
} from "@/lib/ministry-signing";
import { formatMinistryAssignmentLabel } from "@/lib/work-ministry-labels";
import { EmptyState, panelCard, SectionHeader } from "./person-detail-ui";
import { PersonAttendanceSection } from "./person-attendance-section";
import { PersonBaptismSection } from "./person-baptism-section";
import { PersonMemorialSection } from "./person-memorial-section";
import { PersonOverviewSection } from "./person-overview-section";
import type { PersonAttendanceRow } from "../_lib/person-attendance";
import type { PersonPastoralStatus } from "../_lib/person-pastoral-status";
import { isPastoralAlertLevel } from "../_lib/person-pastoral-status";
import { cn } from "@/lib/utils";
import { useDiscipleship } from "@/lib/discipleship";
import { EnrollParticipantDialog } from "../../discipleship/_components/enroll-participant-dialog";

export type PersonDetailTab =
  | "overview"
  | "community"
  | "attendance"
  | "growth";

function parseTab(value: string | null): PersonDetailTab {
  if (value === "community" || value === "attendance" || value === "growth") {
    return value;
  }
  return "overview";
}

type PersonDetailTabsProps = {
  personId: string;
  person: Person;
  isEditing: boolean;
  isSaving: boolean;
  editRole: string;
  editStatus: string;
  editGender: PersonGender | "";
  onEditRoleChange: (value: string) => void;
  onEditStatusChange: (value: string) => void;
  onEditGenderChange: (value: PersonGender | "") => void;
  onUpdate: (e: React.FormEvent<HTMLFormElement>) => void;
  household: Household | undefined;
  householdMembers: Person[];
  hasHousehold: boolean;
  inFamilyHousehold: boolean;
  onHouseholdAssignClick: () => void;
  onCreateMemberId: () => void;
  ministriesList: (WorkMinistryMember & {
    ministry?: WorkMinistry;
    team?: WorkMinistryTeam;
  })[];
  onAssignMinistryClick: () => void;
  lifeGroups: Array<{
    id: string;
    group?: { name: string; description?: string };
  }>;
  cellGroup:
    | {
        group?: { name: string };
        role: "Leader" | "Member";
      }
    | undefined;
  discipleshipRole: string | null;
  discipleshipBadges: Array<{
    enrollmentId: string;
    trackId: string;
    trackName: string;
    category: string;
    color: string;
    earnedAt: string;
  }>;
  trainingBadges: Array<{
    progressId: string;
    courseName: string;
    category: string;
    earnedAt: string;
  }>;
  activeTraining: Array<{
    course?: { name: string };
    progressPercent: number;
    progress: { id: string };
  }>;
  completedTraining: unknown[];
  personEvents: Array<{
    registration: { id: string; roleInEvent: string };
    event?: { title: string; type: string; startDate: string };
  }>;
  profileDetails: PersonProfileDetails;
  trackBadgeColors: Record<string, string>;
  attendanceRows: PersonAttendanceRow[];
  attendanceHydrated: boolean;
  pastoralStatus: PersonPastoralStatus;
  people: Person[];
};

export function PersonDetailTabs(props: PersonDetailTabsProps) {
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const {
    tracks,
    enrollments,
    enrollPerson,
    isSaving: isEnrolling,
    hydrated,
  } = useDiscipleship();
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = parseTab(searchParams.get("tab"));

  const setActiveTab = (tab: string) => {
    router.replace(`/people/${props.personId}?tab=${tab}`, { scroll: false });
  };

  useEffect(() => {
    if (props.isEditing && activeTab !== "overview") {
      router.replace(`/people/${props.personId}?tab=overview`, {
        scroll: false,
      });
    }
  }, [props.isEditing, props.personId, activeTab, router]);

  const {
    person,
    personId,
    isEditing,
    isSaving,
    editRole,
    editStatus,
    editGender,
    onEditRoleChange,
    onEditStatusChange,
    onEditGenderChange,
    onUpdate,
    household,
    householdMembers,
    hasHousehold,
    inFamilyHousehold,
    onHouseholdAssignClick,
    onCreateMemberId,
    ministriesList,
    onAssignMinistryClick,
    lifeGroups,
    cellGroup,
    discipleshipRole,
    discipleshipBadges,
    trainingBadges,
    activeTraining,
    completedTraining,
    personEvents,
    profileDetails,
    trackBadgeColors,
    attendanceRows,
    attendanceHydrated,
    pastoralStatus,
    people,
  } = props;

  const communityCount =
    ministriesList.length + lifeGroups.length + (cellGroup ? 1 : 0);
  const growthCount =
    profileDetails.discipleship.activeEnrollments.length +
    activeTraining.length +
    discipleshipBadges.length +
    personEvents.length +
    profileDetails.baptism.records.length;

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <div className="overflow-x-auto rounded-xl border border-border/70 bg-card shadow-sm">
        <TabsList>
          <TabsTrigger
            value="overview"
            disabled={isEditing && activeTab !== "overview"}
          >
            <User className="w-3.5 h-3.5" />
            Overview
            {!person.isVisitor &&
              isPastoralAlertLevel(pastoralStatus.level) && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              )}
          </TabsTrigger>
          <TabsTrigger value="community" disabled={isEditing}>
            <Users className="w-3.5 h-3.5" />
            Community
            {communityCount > 0 && (
              <span className="text-[10px] tabular-nums opacity-70">
                ({communityCount})
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="attendance" disabled={isEditing}>
            <CalendarCheck className="w-3.5 h-3.5" />
            Attendance
          </TabsTrigger>
          <TabsTrigger value="growth" disabled={isEditing}>
            <Sparkles className="w-3.5 h-3.5" />
            Growth
            {growthCount > 0 && (
              <span className="text-[10px] tabular-nums opacity-70">
                ({growthCount})
              </span>
            )}
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="overview" className="mt-4">
        <PersonOverviewSection
          personId={personId}
          person={person}
          pastoralStatus={pastoralStatus}
          isEditing={isEditing}
          isSaving={isSaving}
          editRole={editRole}
          editStatus={editStatus}
          editGender={editGender}
          onEditRoleChange={onEditRoleChange}
          onEditStatusChange={onEditStatusChange}
          onEditGenderChange={onEditGenderChange}
          onUpdate={onUpdate}
          household={household}
          householdMembers={householdMembers}
          hasHousehold={hasHousehold}
          inFamilyHousehold={inFamilyHousehold}
          onHouseholdAssignClick={onHouseholdAssignClick}
          onCreateMemberId={onCreateMemberId}
          lifeGroups={lifeGroups}
          cellGroup={cellGroup}
        />
      </TabsContent>

      <TabsContent value="community" className="mt-4 space-y-5">
        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={Award}
            title="Ministry Assignments"
            description={`${ministriesList.length} active assignment${ministriesList.length !== 1 ? "s" : ""}`}
            action={
              <Button
                variant="outline"
                size="sm"
                className="rounded-lg shrink-0"
                onClick={onAssignMinistryClick}
              >
                Assign
              </Button>
            }
          />
          <div className="mt-4">
            {ministriesList.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No ministry assignments"
                description="Assign this person to a work ministry team."
                action={
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onAssignMinistryClick}
                    className="rounded-xl"
                  >
                    Assign to Ministry
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {ministriesList.map(assignment => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-white truncate">
                        {assignment.ministry?.name}
                      </p>
                      {assignment.ministry?.description && (
                        <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5 line-clamp-1">
                          {assignment.ministry.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                      <Badge variant="secondary" className="rounded-lg">
                        {formatMinistryAssignmentLabel(assignment)}
                      </Badge>
                      <Badge
                        className={cn(
                          "rounded-lg",
                          MINISTRY_SIGNING_COLORS[
                            getMinistrySigningStatus(assignment)
                          ],
                        )}
                      >
                        {
                          MINISTRY_SIGNING_LABELS[
                            getMinistrySigningStatus(assignment)
                          ]
                        }
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={Users}
            title="Life Groups"
            description={`${lifeGroups.length} group${lifeGroups.length !== 1 ? "s" : ""}`}
          />
          <div className="mt-4">
            {lifeGroups.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No life groups"
                description="This person isn't enrolled in a life group yet."
              />
            ) : (
              <div className="space-y-2">
                {lifeGroups.map(membership => (
                  <div
                    key={membership.id}
                    className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                  >
                    <p className="font-medium text-slate-900 dark:text-white">
                      {membership.group?.name}
                    </p>
                    {membership.group?.description && (
                      <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                        {membership.group.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={Users}
            title="Cell Group"
            description={
              cellGroup
                ? `${cellGroup.group?.name} · ${cellGroup.role === "Leader" ? "Cell Leader" : "Member"}`
                : "Not assigned to a cell group"
            }
          />
          <div className="mt-4">
            {!cellGroup ? (
              <EmptyState
                icon={Users}
                title="No cell group"
                description="This person is not assigned to a cell group yet."
              />
            ) : (
              <div className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30">
                <p className="font-medium text-slate-900 dark:text-white">
                  {cellGroup.group?.name}
                </p>
                <Badge variant="secondary" className="rounded-lg mt-2">
                  {cellGroup.role === "Leader" ? "Cell Leader" : "Member"}
                </Badge>
              </div>
            )}
          </div>
        </div>
      </TabsContent>

      <TabsContent value="attendance" className="mt-4">
        <PersonAttendanceSection
          personId={personId}
          lastAttendance={person.lastAttendance}
          attendanceRows={attendanceRows}
          hydrated={attendanceHydrated}
        />
      </TabsContent>

      <TabsContent value="growth" className="mt-4 space-y-5">
        <PersonBaptismSection
          person={person}
          people={people}
          baptismRecords={profileDetails.baptism.records}
        />

        <PersonMemorialSection person={person} />

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={BookOpen}
            title="Active Discipleship Programs"
            action={
              <Button
                size="sm"
                variant="outline"
                className="h-auto min-h-9 shrink-0 whitespace-normal"
                disabled={!hydrated || isEnrolling}
                onClick={() => setIsEnrollOpen(true)}
              >
                <UserPlus className="size-4 shrink-0" aria-hidden="true" />
                <span className="max-w-20 sm:max-w-none">
                  Enroll in program
                </span>
              </Button>
            }
            description={
              discipleshipRole
                ? `Active as ${discipleshipRole}`
                : "No active discipleship enrollments"
            }
          />
          <div className="mt-4">
            {profileDetails.discipleship.activeEnrollments.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="No active enrollments"
                description="Enroll this person in a program to track their role and mentor. Completed programs appear under Discipleship Badges."
              />
            ) : (
              <div className="space-y-2">
                {profileDetails.discipleship.activeEnrollments.map(
                  (entry, i) => (
                    <div
                      key={`${entry.trackName}-${i}`}
                      className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                    >
                      <p className="font-medium text-slate-900 dark:text-white">
                        {entry.trackName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                        {entry.role}
                        {entry.mentorName
                          ? ` · Mentor: ${entry.mentorName}`
                          : ""}
                      </p>
                    </div>
                  ),
                )}
              </div>
            )}
          </div>
        </div>

        <EnrollParticipantDialog
          key={personId}
          open={isEnrollOpen}
          onOpenChange={setIsEnrollOpen}
          trackId={null}
          fixedPerson={person}
          tracks={tracks}
          people={people}
          enrollments={enrollments}
          isSaving={isEnrolling}
          onEnroll={enrollPerson}
        />

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={GraduationCap}
            title="Training"
            description={`${activeTraining.length} in progress · ${completedTraining.length} completed`}
          />
          <div className="mt-4 space-y-4">
            {activeTraining.length === 0 && completedTraining.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="No training history"
                description="Enroll this person in a training course to track progress."
              />
            ) : (
              <>
                {activeTraining.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-zinc-500 uppercase tracking-wide">
                      In progress
                    </p>
                    {activeTraining.map(
                      ({ course, progressPercent, progress: p }) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                        >
                          <p className="font-medium text-slate-900 dark:text-white">
                            {course?.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                            {progressPercent}% complete
                          </p>
                        </div>
                      ),
                    )}
                  </div>
                )}
                {trainingBadges.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-500 dark:text-zinc-500 uppercase tracking-wide">
                      Completed
                    </p>
                    {trainingBadges.map(badge => (
                      <div
                        key={badge.progressId}
                        className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                      >
                        <Award className="size-5 shrink-0 text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]" />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-white truncate">
                            {badge.courseName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-zinc-500">
                            {badge.category} ·{" "}
                            {new Date(badge.earnedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={BookOpen}
            title="Discipleship Badges"
            description={`${discipleshipBadges.length} track${discipleshipBadges.length !== 1 ? "s" : ""} completed`}
          />
          <div className="mt-4">
            {discipleshipBadges.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No badges earned yet"
                description="Complete all milestones in a discipleship track to earn a badge."
              />
            ) : (
              <div className="space-y-2">
                {discipleshipBadges.map(badge => (
                  <button
                    key={badge.enrollmentId}
                    type="button"
                    onClick={() =>
                      router.push(`/discipleship/${badge.trackId}`)
                    }
                    className="w-full flex items-center gap-3 p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 hover:bg-slate-100/60 dark:border-zinc-700/70 dark:bg-zinc-800/30 dark:hover:bg-zinc-800/50 transition-colors text-left"
                  >
                    <div
                      className={`shrink-0 w-10 h-10 rounded-xl bg-gradient-to-br ${trackBadgeColors[badge.color] ?? trackBadgeColors.blue} flex items-center justify-center shadow-sm`}
                    >
                      <Award className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-900 dark:text-white truncate">
                        {badge.trackName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                        {badge.category} · Earned{" "}
                        {new Date(badge.earnedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge variant="secondary" className="rounded-lg shrink-0">
                      Completed
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className={cn(panelCard, "p-5")}>
          <SectionHeader
            icon={CalendarDays}
            title="Programs & Events"
            description={`${personEvents.length} registration${personEvents.length !== 1 ? "s" : ""}`}
          />
          <div className="mt-4">
            {personEvents.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No event history"
                description="Register this person for church events like VBS, camps, or retreats."
              />
            ) : (
              <div className="space-y-2">
                {personEvents.map(({ registration, event }) => (
                  <div
                    key={registration.id}
                    className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/40 dark:border-zinc-700/70 dark:bg-zinc-800/30"
                  >
                    <p className="font-medium text-slate-900 dark:text-white">
                      {event?.title ?? "Event"}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                      {event?.type} · {registration.roleInEvent}
                      {event?.startDate
                        ? ` · ${new Date(event.startDate).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
