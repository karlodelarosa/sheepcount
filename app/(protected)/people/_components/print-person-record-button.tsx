"use client";

import { Printer } from "lucide-react";
import { toast } from "sonner";
import { useTenant } from "@/app/providers/tenant-provider";
import { Button } from "@/components/ui/button";
import { useBaptism } from "@/lib/baptism";
import { useDiscipleship } from "@/lib/discipleship";
import { useEvents } from "@/lib/events";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import {
  getMembershipDisplayLabel,
  getMembershipFacts,
  getPersonVisitDate,
  isMemberType,
} from "@/lib/membership-path";
import { useMemorial } from "@/lib/memorials";
import {
  getMinistrySigningStatus,
  MINISTRY_SIGNING_LABELS,
} from "@/lib/ministry-signing";
import { isMenuItemShownInNavigation } from "@/lib/navigation-visibility";
import { useOrganizationSettings } from "@/lib/organization-settings";
import type { Household, Person } from "@/lib/people";
import { useServiceAttendance } from "@/lib/service-attendance";
import { useEntitlements } from "@/lib/subscription/use-entitlements";
import type { PersonProfileDetails } from "@/lib/supabase/person-profile";
import { useTraining } from "@/lib/training";
import { formatMinistryAssignmentLabel } from "@/lib/work-ministry-labels";
import {
  buildPersonAttendanceStats,
  getPersonAttendanceRows,
  getPersonRecentAttendance,
  getPersonServiceBreakdown,
} from "../_lib/person-attendance";
import {
  formatRecordDate,
  openPersonRecordPrint,
  type PersonRecordSection,
} from "../_lib/person-record-print";

type PrintPersonRecordButtonProps = {
  person: Person;
  household?: Household;
  householdMembers: Person[];
  profileDetails: PersonProfileDetails;
};

export function PrintPersonRecordButton({
  person,
  household,
  householdMembers,
  profileDetails,
}: PrintPersonRecordButtonProps) {
  const { tenant } = useTenant();
  const { settings: orgSettings, hydrated: settingsReady } =
    useOrganizationSettings();
  const { entitlements } = useEntitlements();
  const {
    getPersonMinistries,
    getPersonLifeGroups,
    getPersonCellGroup,
    hydrated: groupsReady,
  } = useGroupsMinistry();
  const { hydrated: discipleshipReady } = useDiscipleship();
  const {
    getPersonActiveCourses,
    getPersonCompletedCourses,
    hydrated: trainingReady,
  } = useTraining();
  const { hydrated: eventsReady } = useEvents();
  const { hydrated: baptismReady } = useBaptism();
  const { records: memorialRecords, hydrated: memorialsReady } = useMemorial();
  const { attendanceRows, hydrated: attendanceReady } = useServiceAttendance();

  // A record printed before everything loads would silently miss sections.
  const ready =
    settingsReady &&
    groupsReady &&
    discipleshipReady &&
    trainingReady &&
    eventsReady &&
    baptismReady &&
    memorialsReady &&
    attendanceReady;

  const buildSections = (): PersonRecordSection[] => {
    const facts = getMembershipFacts(person);
    const isMember = isMemberType(person.membershipType);
    const cellGroup = getPersonCellGroup(person.id);
    const personRows = getPersonAttendanceRows(attendanceRows, person.id);
    const attendance = buildPersonAttendanceStats(
      attendanceRows,
      person.id,
      person.lastAttendance,
    );
    const memorial = isMenuItemShownInNavigation(
      "memorials",
      orgSettings,
      entitlements.modules,
    )
      ? memorialRecords.find(record => record.personId === person.id)
      : undefined;

    return [
      {
        title: "Personal information",
        fields: [
          { label: "First name", value: person.firstName },
          { label: "Birthdate", value: formatRecordDate(person.birthdate) },
          { label: "Middle name", value: person.middleName },
          {
            label: "Age",
            value: person.birthdate ? String(person.age) : "",
          },
          { label: "Last name", value: person.lastName },
          { label: "Gender", value: person.gender },
        ],
      },
      {
        title: "Contact",
        fields: [
          { label: "Phone", value: person.phone },
          { label: "Email", value: person.email },
          { label: "Social media", value: person.socialContact },
          { label: "Address", value: household?.address },
        ],
      },
      {
        title: "Church membership",
        fields: [
          {
            label: "Membership",
            value: getMembershipDisplayLabel(
              person.membershipType,
              getPersonVisitDate(person),
            ),
          },
          { label: "Status", value: person.status },
          {
            label: "Member ID",
            value: person.memberId,
            missing: isMember ? "Not created" : "Not a member yet",
          },
          {
            label: "Member since",
            value: formatRecordDate(person.memberSince),
            missing: isMember ? "Not recorded" : "Not a member yet",
          },
          {
            label: "201 file",
            value: facts.has201File ? "Confirmed" : "Not confirmed",
          },
          {
            label: "Church work",
            value: facts.isWorkingInChurch ? "Yes" : "No",
          },
          {
            label: "First attendance",
            value: formatRecordDate(getPersonVisitDate(person)),
            missing: "Not recorded",
          },
          {
            label: "Directory entry",
            value: formatRecordDate(person.joinDate),
            missing: "Not recorded",
          },
        ],
      },
      {
        title: "Household",
        fields: household
          ? [
              {
                label: "Household",
                value: person.householdName || household.name,
              },
              { label: "Role", value: person.role },
            ]
          : undefined,
        entries: householdMembers.map(member => ({
          title: member.name,
          details: [member.role],
        })),
      },
      {
        title: "Ministries",
        entries: getPersonMinistries(person.id).map(assignment => ({
          title: assignment.ministry?.name ?? "Ministry",
          details: [
            formatMinistryAssignmentLabel(assignment),
            MINISTRY_SIGNING_LABELS[getMinistrySigningStatus(assignment)],
          ],
          date: formatRecordDate(assignment.assignedDate),
        })),
      },
      {
        title: "Groups",
        entries: [
          ...(cellGroup
            ? [
                {
                  title: cellGroup.group?.name ?? "Cell group",
                  details: [
                    cellGroup.role === "Leader"
                      ? "Cell group leader"
                      : "Cell group member",
                  ],
                  date: formatRecordDate(cellGroup.joinedDate),
                },
              ]
            : []),
          ...getPersonLifeGroups(person.id).map(membership => ({
            title: membership.group?.name ?? "Life group",
            details: ["Life group"],
            date: formatRecordDate(membership.joinedDate),
          })),
        ],
      },
      {
        title: "Water baptism",
        entries: orgSettings.waterBaptismEnabled
          ? profileDetails.baptism.records.map(record => ({
              title: record.location || "Water baptism",
              details: [
                record.officiantName
                  ? `Officiant: ${record.officiantName}`
                  : null,
                record.notes,
              ],
              date: formatRecordDate(record.baptizedAt),
            }))
          : undefined,
      },
      {
        title: "Discipleship",
        entries: [
          ...profileDetails.discipleship.activeEnrollments.map(entry => ({
            title: entry.trackName,
            details: [
              entry.role,
              entry.mentorName ? `Mentor: ${entry.mentorName}` : null,
            ],
            date: "In progress",
          })),
          ...profileDetails.discipleship.badges.map(badge => ({
            title: badge.trackName,
            details: [badge.category, "Completed"],
            date: formatRecordDate(badge.earnedAt),
          })),
        ],
      },
      {
        title: "Training",
        entries: [
          ...getPersonActiveCourses(person.id).map(
            ({ course, progressPercent }) => ({
              title: course?.name ?? "Course",
              details: [`${progressPercent}% complete`],
              date: "In progress",
            }),
          ),
          ...getPersonCompletedCourses(person.id).map(
            ({ course, progress }) => ({
              title: course?.name ?? "Course",
              details: ["Completed"],
              date: formatRecordDate(progress.completedAt),
            }),
          ),
        ],
      },
      {
        title: "Programs and events",
        entries: profileDetails.events.map(event => ({
          title: event.title,
          details: [event.type, event.roleInEvent],
          date: formatRecordDate(event.startDate),
        })),
      },
      {
        title: "Service attendance",
        fields:
          attendance.totalAttended > 0 || attendance.lastAttendanceDate
            ? [
                {
                  label: "Services attended",
                  value: String(attendance.totalAttended),
                },
                {
                  label: "Last attended",
                  value: formatRecordDate(attendance.lastAttendanceDate),
                  missing: "Not recorded",
                },
                {
                  label: "Recent Sundays",
                  value:
                    attendance.sundaySessionsInPeriod > 0
                      ? `${attendance.sundayAttended} of ${attendance.sundaySessionsInPeriod} (${attendance.sundayRate}%)`
                      : "",
                  missing: "Not recorded",
                },
                {
                  label: "By service",
                  value: getPersonServiceBreakdown(personRows)
                    .map(service => `${service.serviceType}: ${service.count}`)
                    .join(", "),
                  missing: "Not recorded",
                },
              ]
            : undefined,
      },
      {
        title: "Most recent services",
        entries: getPersonRecentAttendance(personRows).map(row => ({
          title: row.serviceType,
          date: formatRecordDate(row.date),
        })),
      },
      {
        title: "In loving memory",
        fields: memorial
          ? [
              {
                label: "Date of death",
                value: formatRecordDate(memorial.deathDate),
              },
              {
                label: "Service date",
                value: formatRecordDate(memorial.serviceDate),
                missing: "Not recorded",
              },
              {
                label: "Location",
                value: memorial.location,
                missing: "Not recorded",
              },
              {
                label: "Officiant",
                value: memorial.officiantName,
                missing: "Not recorded",
              },
              {
                label: "Survived by",
                value: memorial.survivedBy,
                missing: "Not recorded",
              },
              {
                label: "Notes",
                value: memorial.notes,
                missing: "None",
              },
            ]
          : undefined,
      },
    ];
  };

  const handlePrint = () => {
    const organization =
      tenant?.organizations?.[0] ?? tenant?.tenant.organizations?.[0] ?? null;

    const opened = openPersonRecordPrint({
      organization: {
        name: organization?.name ?? tenant?.tenant.name ?? "Church",
        address: organization?.address ?? "",
        phone: organization?.phone ?? "",
        logoUrl: organization?.image || null,
      },
      name: person.name,
      memberId: person.memberId,
      summary: [
        getMembershipDisplayLabel(
          person.membershipType,
          getPersonVisitDate(person),
        ),
        person.status,
        person.isVisitor ? "Visitor" : "",
      ],
      sections: buildSections(),
    });

    if (!opened) {
      toast.error("Print window was blocked", {
        description: "Allow pop-ups for this site, then press Print again.",
      });
    }
  };

  return (
    <Button
      variant="outline"
      className="rounded-xl"
      disabled={!ready}
      onClick={handlePrint}
    >
      <Printer className="w-4 h-4 mr-2" />
      Print
    </Button>
  );
}
