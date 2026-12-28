"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  Briefcase,
  Settings2,
  UserRound,
  Plus,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  ChevronRight,
} from "lucide-react";
import { DirectoryTitleCard } from "@/components/ui/directory-page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { usePeople } from "@/lib/people";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import type { WorkMinistry } from "@/lib/supabase/work-ministries";
import {
  countSigned,
  getMinistrySigningStatus,
  MINISTRY_SIGNING_COLORS,
  MINISTRY_SIGNING_LABELS,
} from "@/lib/ministry-signing";
import { formatMinistryAssignmentLabel } from "@/lib/work-ministry-labels";
import { cn } from "@/lib/utils";
import { AddWorkMinistryDialog } from "./_components/add-work-ministry-dialog";
import { DeleteMinistryButton } from "./_components/delete-ministry-button";
import { MinistrySettingsDialog } from "./_components/ministry-settings-dialog";
import {
  filterMinistries,
  getMinistryContents,
  getMinistryCounts,
  type MinistryQuickFilter,
  type TeamFilter,
} from "./_lib/directory";

const accent =
  "bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)] hover:text-[var(--accent-color-foreground)]";
const softAccent =
  "bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]";

export function MinistriesView() {
  const { people } = usePeople();
  const { workMinistries, workMinistryMembers, workMinistryTeams, hydrated } =
    useGroupsMinistry();
  const [addOpen, setAddOpen] = useState(false);
  const [settingsMinistry, setSettingsMinistry] = useState<WorkMinistry | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [teamFilter, setTeamFilter] = useState<TeamFilter>("all");
  const [quick, setQuick] = useState<MinistryQuickFilter>("all");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const counts = getMinistryCounts(workMinistries, workMinistryMembers);
  const filtered = filterMinistries(
    workMinistries,
    workMinistryMembers,
    workMinistryTeams,
    search,
    teamFilter,
    quick,
  );
  const active = Boolean(search || teamFilter !== "all" || quick !== "all");
  const quickFilters = [
    { key: "all", label: "All Ministries", icon: Users },
    { key: "members", label: "With People", icon: Users },
    { key: "missing", label: "Head Missing", icon: UserRound },
  ] as const;
  function reset() {
    setSearch("");
    setTeamFilter("all");
    setQuick("all");
  }
  function actions(ministry: WorkMinistry) {
    const isEmpty =
      getMinistryContents(ministry, workMinistryMembers, workMinistryTeams)
        .length === 0;
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 rounded-xl"
          onClick={() => setSettingsMinistry(ministry)}
        >
          <Settings2 className="size-4" />
          Settings
        </Button>
        {isEmpty && (
          <DeleteMinistryButton
            ministry={ministry}
            size="sm"
            className="gap-1.5 rounded-xl"
          />
        )}
        <Button
          asChild
          variant="outline"
          size="icon"
          className="ml-auto size-9 shrink-0 rounded-full"
        >
          <Link
            href={`/work-ministry/${ministry.id}`}
            aria-label={`View ${ministry.name}`}
          >
            <ChevronRight className="size-4" />
          </Link>
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <DirectoryTitleCard
        title="Work Ministry"
        description="Organize ministries, serving teams, and member assignments"
        icon={Briefcase}
        action={{
          label: "Add Ministry",
          icon: Plus,
          onClick: () => setAddOpen(true),
          disabled: !hydrated,
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter ministries"
        >
          {quickFilters.map(({ key, label, icon: Icon }) => (
            <Button
              key={key}
              variant="outline"
              aria-pressed={quick === key}
              onClick={() => setQuick(key)}
              className={cn(
                "min-h-11 gap-2 rounded-xl px-4",
                quick === key && accent,
              )}
            >
              <Icon className="size-4" />
              {label}
              <span className="rounded-full bg-background/80 px-2 py-0.5 text-xs text-foreground">
                {hydrated ? counts[key] : "—"}
              </span>
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            className="min-h-11 gap-2 rounded-xl"
            aria-expanded={filtersOpen}
            aria-controls="work-ministry-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
          >
            <SlidersHorizontal className="size-4" />
            Filters{teamFilter !== "all" ? " (1)" : ""}
          </Button>
          <div
            className={cn("flex rounded-xl p-1", softAccent)}
            role="group"
            aria-label="Display mode"
          >
            {(
              [
                { key: "cards", label: "Cards", icon: LayoutGrid },
                { key: "table", label: "Table", icon: List },
              ] as const
            ).map(({ key, label, icon: Icon }) => (
              <Button
                key={key}
                size="sm"
                variant="ghost"
                aria-pressed={view === key}
                onClick={() => setView(key)}
                className={cn(
                  "gap-2 rounded-lg",
                  view === key && "bg-card text-foreground shadow-sm",
                )}
              >
                <Icon className="size-4" />
                {label}
              </Button>
            ))}
          </div>
        </div>
      </div>
      {filtersOpen && (
        <div
          id="work-ministry-filters"
          className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4"
        >
          <div className="w-full space-y-2 sm:w-56">
            <Label htmlFor="work-ministry-teams">Teams</Label>
            <Select
              value={teamFilter}
              onValueChange={value => setTeamFilter(value as TeamFilter)}
            >
              <SelectTrigger id="work-ministry-teams">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  { value: "all", label: "All ministries" },
                  { value: "with", label: "With teams" },
                  { value: "without", label: "Without teams" },
                ].map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="ghost" onClick={reset}>
            Reset filters
          </Button>
        </div>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search ministries"
          placeholder="Search ministries by name or description..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="h-12 rounded-xl bg-muted/40 pl-12"
        />
      </div>
      {active && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span role="status">{filtered.length} ministries found</span>
          <Button variant="ghost" size="sm" onClick={reset}>
            Clear all
          </Button>
        </div>
      )}
      {!hydrated ? (
        <div
          role="status"
          aria-label="Loading ministries"
          aria-busy="true"
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {[0, 1, 2].map(i => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-2xl border bg-card p-8 text-center"
          role="status"
        >
          <Users
            className={cn("mx-auto mb-3 size-8", "text-muted-foreground")}
          />
          <h2 className="text-lg font-semibold">
            {workMinistries.length
              ? "No matching ministries"
              : "No ministries yet"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {workMinistries.length
              ? "Try a different search or clear your filters."
              : "Add your first ministry to organize your serving teams."}
          </p>
          <Button
            className={cn("mt-4", accent)}
            onClick={workMinistries.length ? reset : () => setAddOpen(true)}
          >
            {workMinistries.length ? "Clear all" : "Add Ministry"}
          </Button>
        </div>
      ) : view === "cards" ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map(group => {
            const members = workMinistryMembers.filter(
              m => m.ministryId === group.id,
            );
            const totals = countSigned(members);
            const teamCount = workMinistryTeams.filter(
              team => team.ministryId === group.id,
            ).length;
            return (
              <article
                key={group.id}
                className="relative flex min-w-0 flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-sm hover:bg-[#f2f2f2] dark:hover:bg-muted/50"
              >
                <div className="flex items-start gap-4">
                  <span
                    className={cn(
                      "flex size-14 shrink-0 items-center justify-center rounded-2xl",
                      softAccent,
                    )}
                  >
                    <Briefcase className="size-7" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-bold tracking-tight">
                      {/* The link's ::after covers the card, making all of it clickable. */}
                      <Link
                        className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2"
                        href={`/work-ministry/${group.id}`}
                      >
                        {group.name}
                      </Link>
                    </h2>
                    <Badge variant="secondary" className="mt-1 rounded-full">
                      Ministry
                    </Badge>
                  </div>
                </div>
                <p className="my-4 break-words text-sm text-muted-foreground">
                  {group.description || "No description"}
                </p>
                <p className="mb-3 flex items-start gap-2 text-sm text-muted-foreground">
                  <UserRound className="size-4 shrink-0" />
                  <span className="min-w-0 break-words">
                    Head:{" "}
                    {group.headPersonId
                      ? (people.find(p => p.id === group.headPersonId)?.name ??
                        "Unknown person")
                      : "Not assigned"}
                  </span>
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2 border-t py-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <Users className="size-4 shrink-0" />
                    {totals.signed} signed · {totals.volunteers}{" "}
                    {totals.volunteers === 1 ? "volunteer" : "volunteers"}
                  </span>
                  <span className="flex min-w-0 items-start gap-2">
                    <Settings2 className="size-4 shrink-0" />
                    <span className="break-words">
                      {teamCount} {teamCount === 1 ? "team" : "teams"}
                    </span>
                  </span>
                </div>
                {members.length > 0 && (
                  <div className="mb-4 space-y-2">
                    {members.slice(0, 3).map(member => {
                      const name =
                        people.find(p => p.id === member.personId)?.name ??
                        "Unknown person";
                      const status = getMinistrySigningStatus(member);
                      return (
                        <div
                          key={member.id}
                          className="flex items-center gap-2 text-sm"
                        >
                          <span
                            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
                            aria-hidden="true"
                          >
                            {name.charAt(0)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{name}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {member.teamId || member.serviceRole
                                ? formatMinistryAssignmentLabel({
                                    ...member,
                                    team: workMinistryTeams.find(
                                      team => team.id === member.teamId,
                                    ),
                                  })
                                : "No team assigned"}
                            </span>
                          </span>
                          <Badge
                            className={cn(
                              "shrink-0 text-xs",
                              MINISTRY_SIGNING_COLORS[status],
                            )}
                          >
                            {MINISTRY_SIGNING_LABELS[status]}
                          </Badge>
                        </div>
                      );
                    })}
                    {members.length > 3 && (
                      <p className="text-xs text-muted-foreground">
                        +{members.length - 3} more
                      </p>
                    )}
                  </div>
                )}
                <div className="mt-auto pt-3">
                  <div className="pointer-events-none relative z-10 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
                    {actions(group)}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ministry</TableHead>
                <TableHead>Ministry Head</TableHead>
                <TableHead>People</TableHead>
                <TableHead>Teams</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(group => (
                <TableRow key={group.id}>
                  <TableCell className="min-w-48 max-w-xs">
                    <Link
                      href={`/work-ministry/${group.id}`}
                      className="font-semibold hover:underline"
                    >
                      {group.name}
                    </Link>
                    <p className="mt-1 break-words text-sm text-muted-foreground">
                      {group.description || "No description"}
                    </p>
                  </TableCell>
                  <TableCell>
                    {group.headPersonId
                      ? (people.find(p => p.id === group.headPersonId)?.name ??
                        "Unknown person")
                      : "Not assigned"}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const totals = countSigned(
                        workMinistryMembers.filter(
                          m => m.ministryId === group.id,
                        ),
                      );
                      return `${totals.signed} signed · ${totals.volunteers} volunteers`;
                    })()}
                  </TableCell>
                  <TableCell className="min-w-40 max-w-xs break-words">
                    {
                      workMinistryTeams.filter(
                        team => team.ministryId === group.id,
                      ).length
                    }{" "}
                    teams
                  </TableCell>
                  <TableCell className="min-w-80">{actions(group)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <AddWorkMinistryDialog open={addOpen} onOpenChange={setAddOpen} />
      {settingsMinistry && (
        <MinistrySettingsDialog
          key={settingsMinistry.id}
          ministry={
            workMinistries.find(
              ministry => ministry.id === settingsMinistry.id,
            ) ?? settingsMinistry
          }
          onClose={() => setSettingsMinistry(null)}
        />
      )}
    </div>
  );
}
