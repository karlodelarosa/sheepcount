"use client";

import { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ChevronRight, Layers, Network, Crown } from "lucide-react";
import { usePeople } from "@/lib/people";
import { useLeadership } from "@/lib/leadership";
import { getOrgChartSummary } from "@/lib/supabase/leadership";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map(part => part[0])
    .join("")
    .slice(0, 2);
}

export function OrgChartTab() {
  const { people } = usePeople();
  const { orgChart, hydrated } = useLeadership();

  const summary = useMemo(() => getOrgChartSummary(orgChart), [orgChart]);

  const getPersonName = (personId: string) =>
    people.find(person => person.id === personId)?.name ?? "Unknown";

  const CardBgClass = "min-w-0 rounded-2xl border-border/60 bg-card shadow-sm";
  const TextForegroundClass = "text-slate-900 dark:text-white";
  const TextMutedClass = "text-slate-600 dark:text-zinc-400";
  const HeadPastorBg =
    "from-[var(--accent-color)] to-[var(--accent-color-muted)]";
  const DepartmentIconBg =
    "from-[var(--accent-color)] to-[var(--accent-color-muted)]";
  const MemberAvatarClass =
    "from-slate-900 to-slate-700 dark:from-zinc-700 dark:to-zinc-500";

  const headPastor = orgChart.headPersonId
    ? people.find(person => person.id === orgChart.headPersonId)
    : undefined;

  if (!hydrated) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="organization-summary-title"
        className="grid overflow-hidden rounded-2xl border border-[var(--accent-color-border)] bg-gradient-to-b from-card to-[var(--accent-color-soft)] xl:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]"
      >
        <div className="px-6 py-5 lg:py-6">
          <h2
            id="organization-summary-title"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            Organization Summary
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Overview of ministry structure
          </p>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-4">
          {[
            {
              label: "Main Departments",
              value: summary.mainDepartments,
              icon: Layers,
            },
            {
              label: "Sub-departments",
              value: summary.subDepartments,
              icon: Network,
            },
            {
              label: "Total Members",
              value: summary.totalMembers,
              icon: Users,
            },
            {
              label: "Department Heads",
              value: summary.departmentHeads,
              icon: Crown,
            },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="relative flex min-w-0 flex-col py-4 pl-16 pr-6 xl:py-6 xl:pl-16 xl:pr-4 xl:before:absolute xl:before:inset-y-6 xl:before:left-0 xl:before:w-px xl:before:bg-[var(--accent-color-border)]"
            >
              <dt className="mt-2 text-sm text-muted-foreground">
                <Icon
                  className="absolute left-6 top-1/2 size-7 -translate-y-1/2 text-[var(--accent-color)]"
                  aria-hidden="true"
                />
                {label}
              </dt>
              <dd className="order-first text-3xl font-bold tabular-nums leading-none text-foreground">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-labelledby="organization-structure-title"
        className="min-w-0 space-y-6 rounded-2xl border border-border/70 bg-card/60 p-4 sm:p-6"
      >
        <header className="flex items-center gap-4">
          <Network
            className="size-7 shrink-0 text-[var(--accent-color)]"
            aria-hidden="true"
          />
          <div>
            <h2
              id="organization-structure-title"
              className="text-xl font-bold tracking-tight text-foreground"
            >
              Organization Structure
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              The current ministry organization and department structure.
            </p>
          </div>
        </header>
        <Card className={`backdrop-blur-sm ${CardBgClass}`}>
          <CardHeader>
            <div className="flex items-center justify-center">
              {headPastor ? (
                <div className="text-center">
                  <div
                    className={`w-24 h-24 rounded-full bg-gradient-to-br ${HeadPastorBg} flex items-center justify-center mx-auto mb-4 shadow-lg`}
                  >
                    <span className="text-[var(--accent-color-foreground)] text-xl font-semibold">
                      {getInitials(headPastor.name)}
                    </span>
                  </div>
                  <CardTitle className={`mb-2 ${TextForegroundClass}`}>
                    {headPastor.name}
                  </CardTitle>
                  <Badge className="bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
                    Head Pastor
                  </Badge>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className={TextMutedClass}>
                    No head pastor assigned yet. Set one in organization
                    leadership or assign a Head Pastor admin position.
                  </p>
                </div>
              )}
            </div>
          </CardHeader>
        </Card>

        {orgChart.departments.length === 0 ? (
          <Card className={`backdrop-blur-sm ${CardBgClass}`}>
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-slate-300 dark:text-zinc-700" />
              <p className={TextMutedClass}>
                No ministry departments yet. Work ministries appear here as
                organization departments.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {orgChart.departments.map(department => {
              const deptHead = department.headPersonId
                ? people.find(person => person.id === department.headPersonId)
                : undefined;

              return (
                <Card
                  key={department.id}
                  className={`backdrop-blur-sm ${CardBgClass}`}
                >
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-16 h-16 rounded-xl bg-gradient-to-br ${DepartmentIconBg} flex items-center justify-center shadow-sm`}
                      >
                        <Users className="w-8 h-8 text-white" />
                      </div>
                      <div className="flex-1">
                        <CardTitle className={TextForegroundClass}>
                          {department.name}
                        </CardTitle>
                        <CardDescription className={TextMutedClass}>
                          {deptHead
                            ? `Led by ${deptHead.name}`
                            : "No department head assigned — set one on the Work ministry page"}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {deptHead && (
                      <div className="p-3 rounded-xl border border-slate-200/60 bg-slate-50 dark:border-zinc-700/60 dark:bg-zinc-900/40">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-lg bg-gradient-to-br ${MemberAvatarClass} flex items-center justify-center shadow-sm`}
                          >
                            <span className="text-white">
                              {deptHead.name.charAt(0)}
                            </span>
                          </div>
                          <div className="flex-1">
                            <p className={TextForegroundClass}>
                              {deptHead.name}
                            </p>
                            <p className={TextMutedClass}>Department Head</p>
                          </div>
                          <Badge
                            variant="outline"
                            className="border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300"
                          >
                            Leader
                          </Badge>
                        </div>
                      </div>
                    )}

                    {department.subDepartments.length > 0 && (
                      <div className="space-y-3 pt-2 border-t border-slate-200/60 dark:border-zinc-700/60">
                        <p className={TextMutedClass}>Sub-departments</p>
                        {department.subDepartments.map(subDept => (
                          <Card
                            key={subDept.id}
                            className="border-slate-200/60 bg-white/30 dark:border-zinc-700/60 dark:bg-zinc-900/40"
                          >
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className={TextForegroundClass}>
                                    {subDept.name}
                                  </h4>
                                  <p className={TextMutedClass}>
                                    {subDept.roles.length > 0
                                      ? subDept.roles.join(", ")
                                      : "Team members"}
                                  </p>
                                </div>
                                <Badge
                                  variant="secondary"
                                  className="bg-slate-100 text-slate-700 dark:bg-zinc-700 dark:text-zinc-300"
                                >
                                  {subDept.memberIds.length} members
                                </Badge>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-2">
                              {subDept.memberIds.length === 0 ? (
                                <p className={`text-sm ${TextMutedClass} px-2`}>
                                  No members assigned to this team yet
                                </p>
                              ) : (
                                subDept.memberIds.map(memberId => (
                                  <div
                                    key={memberId}
                                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50/50 transition-colors dark:hover:bg-zinc-700/50"
                                  >
                                    <div
                                      className={`w-8 h-8 rounded-lg bg-gradient-to-br ${MemberAvatarClass} flex items-center justify-center`}
                                    >
                                      <span className="text-white text-sm">
                                        {getPersonName(memberId).charAt(0)}
                                      </span>
                                    </div>
                                    <div className="flex-1">
                                      <p className={TextForegroundClass}>
                                        {getPersonName(memberId)}
                                      </p>
                                    </div>
                                    <ChevronRight className={TextMutedClass} />
                                  </div>
                                ))
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {department.subDepartments.length === 0 &&
                      department.directMemberIds.length > 0 && (
                        <div className="space-y-2 pt-2 border-t border-slate-200/60 dark:border-zinc-700/60">
                          <p className={TextMutedClass}>Members</p>
                          {department.directMemberIds.map(memberId => (
                            <div
                              key={memberId}
                              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50/50 transition-colors dark:hover:bg-zinc-700/50"
                            >
                              <div
                                className={`w-8 h-8 rounded-lg bg-gradient-to-br ${MemberAvatarClass} flex items-center justify-center`}
                              >
                                <span className="text-white text-sm">
                                  {getPersonName(memberId).charAt(0)}
                                </span>
                              </div>
                              <div className="flex-1">
                                <p className={TextForegroundClass}>
                                  {getPersonName(memberId)}
                                </p>
                              </div>
                              <ChevronRight className={TextMutedClass} />
                            </div>
                          ))}
                        </div>
                      )}

                    {department.subDepartments.length === 0 &&
                      department.directMemberIds.length === 0 && (
                        <div className="p-6 text-center border border-dashed border-slate-300/60 rounded-xl dark:border-zinc-700/60">
                          <p className={TextMutedClass}>
                            No teams or members assigned yet
                          </p>
                        </div>
                      )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
