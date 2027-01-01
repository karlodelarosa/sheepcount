"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock3,
  Heart,
  Images,
  Layers,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Play,
  Search,
  SlidersHorizontal,
  Sprout,
  Star,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  challengeStatus,
  type ManagedChallengeSchedule,
  type OrganizationChallenge,
} from "@/lib/supabase/circles-challenges";
import { cn } from "@/lib/utils";

const filters = [
  { label: "All Challenges", icon: Layers },
  { label: "Published", icon: Play },
  { label: "Scheduled", icon: Clock3 },
  { label: "Disabled", icon: PauseCircle },
] as const;
const icons = {
  hello: Star,
  faith: Sprout,
  word: BookOpen,
  leaders: Users,
  gratitude: Heart,
};
const dateFormatter = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Manila",
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function OrganizationChallengesList({
  schedule,
  loading = false,
  error = "",
  actions,
  onEdit,
  onReview,
}: {
  schedule: ManagedChallengeSchedule | null;
  loading?: boolean;
  error?: string;
  actions?: ReactNode;
  onEdit: (challenge: OrganizationChallenge) => void;
  onReview?: (challenge: OrganizationChallenge) => void;
}) {
  const openingEditor = useRef(false);
  const [filter, setFilter] = useState<string>("All Challenges");
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("all");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const challenges = schedule?.challenges ?? [];
  const status = (challenge: OrganizationChallenge) =>
    challengeStatus(challenge, Boolean(schedule?.enabled), now);
  const visible = challenges
    .filter(
      challenge =>
        (filter === "All Challenges" || status(challenge) === filter) &&
        challenge.title.toLowerCase().includes(query.trim().toLowerCase()) &&
        (range === "all" ||
          (range === "upcoming"
            ? Date.parse(challenge.starts_at) > now
            : range === "past"
              ? Date.parse(challenge.ends_at) <= now
              : Date.parse(challenge.starts_at) <= now &&
                Date.parse(challenge.ends_at) > now)),
    )
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[270px_minmax(0,1fr)]">
      <aside
        aria-label="Challenge filters"
        className="rounded-2xl border bg-card p-4 text-card-foreground xl:p-5"
      >
        <nav
          aria-label="Challenge status"
          className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1"
        >
          {filters.map(({ label, icon: Icon }) => {
            const active = filter === label;
            const count =
              label === "All Challenges"
                ? challenges.length
                : challenges.filter(challenge => status(challenge) === label)
                    .length;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(label)}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-orange-50 font-semibold text-foreground dark:bg-orange-950/30"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-5 shrink-0",
                    label === "Published"
                      ? "text-green-600"
                      : label === "Disabled"
                        ? "text-muted-foreground"
                        : "text-orange-500",
                  )}
                />
                <span className="flex-1">{label}</span>
                <span
                  className={cn(
                    "min-w-6 rounded-full text-center tabular-nums",
                    active &&
                      "bg-orange-100 text-orange-900 dark:bg-orange-900 dark:text-orange-100",
                  )}
                >
                  {loading ? "–" : count}
                </span>
              </button>
            );
          })}
        </nav>
        <div className="mt-5 grid gap-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-1">
          <div className="space-y-2">
            <p className="text-sm font-semibold">Cell Group</p>
            <div
              className="flex h-10 items-center gap-3 rounded-xl border px-3 text-sm"
              aria-describedby="challenge-group-help"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              <span className="flex-1">All Cell Groups</span>
              <ChevronDown
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            </div>
            <p
              id="challenge-group-help"
              className="text-xs text-muted-foreground"
            >
              Shared across your organization.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="challenge-time-range" className="font-semibold">
              Time Range
            </Label>
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger
                id="challenge-time-range"
                className="h-10 rounded-xl"
              >
                <CalendarDays aria-hidden="true" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="current">This Week</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="past">Past Weeks</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </aside>
      <section
        aria-label="Organization challenges"
        className="min-w-0 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm sm:p-6"
      >
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{filter}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage, schedule, and publish challenges for your organization.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto">
            <div className="relative">
              <Search
                className="absolute left-3 top-3 size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Search challenge title"
                placeholder="Search challenge title…"
                value={query}
                onChange={event => setQuery(event.target.value)}
                className="h-10 rounded-xl pl-9 sm:w-72"
              />
            </div>
            {actions && (
              <div className="flex flex-wrap gap-2 sm:justify-end">
                {actions}
              </div>
            )}
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load challenges. {error}
          </p>
        ) : loading ? (
          <div role="status" className="space-y-3">
            <span className="sr-only">Loading challenges…</span>
            {[1, 2, 3].map(key => (
              <div
                key={key}
                className="h-20 animate-pulse rounded-xl bg-muted"
              />
            ))}
          </div>
        ) : (
          <>
            {!schedule?.enabled && (
              <p className="mb-4 text-xs text-muted-foreground">
                Challenges are disabled in Circles. Publishing a new challenge
                enables the schedule, including existing published missions.
              </p>
            )}
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,1fr)_minmax(200px,0.65fr)_110px_36px] gap-4 rounded-lg bg-muted/60 px-3 py-2 text-sm font-semibold xl:grid"
            >
              <span>Challenge</span>
              <span>Schedule</span>
              <span>Status</span>
              <span />
            </div>
            <ul className="divide-y" aria-label="Challenges">
              {visible.map(challenge => {
                const Icon = icons[challenge.badge_key] ?? Star;
                const state = status(challenge);
                const StatusIcon =
                  state === "Scheduled"
                    ? Clock3
                    : state === "Published"
                      ? Play
                      : PauseCircle;
                return (
                  <li
                    key={challenge.id}
                    className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-x-4 gap-y-3 py-4 xl:grid-cols-[minmax(0,1fr)_minmax(200px,0.65fr)_110px_36px] xl:px-3"
                  >
                    <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-4">
                      <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-orange-50 text-orange-500 dark:bg-orange-950/30">
                        <Icon className="size-7" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="break-words font-semibold">
                          <button
                            type="button"
                            onClick={() => onEdit(challenge)}
                            className="rounded text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {challenge.title}
                          </button>
                        </h3>
                        <p className="mt-0.5 break-words text-sm text-muted-foreground">
                          {challenge.mission}
                        </p>
                        {onReview && Date.parse(challenge.starts_at) <= now && (
                          <Button
                            variant="link"
                            size="sm"
                            className="h-auto px-0 py-1"
                            aria-label={`Review submissions for ${challenge.title}`}
                            onClick={() => onReview(challenge)}
                          >
                            <Images className="size-4" aria-hidden="true" />
                            Review submissions
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="col-start-1 row-start-2 text-sm xl:col-start-2 xl:row-start-1">
                      <p className="flex items-center gap-2 font-medium">
                        <CalendarDays
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        Week {challenge.week}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {dateFormatter.format(new Date(challenge.starts_at))} –{" "}
                        {dateFormatter.format(
                          new Date(Date.parse(challenge.ends_at) - 1),
                        )}{" "}
                        · Manila
                      </p>
                    </div>
                    <div className="col-start-1 row-start-3 xl:col-start-3 xl:row-start-1">
                      <Badge
                        variant="secondary"
                        className={cn(
                          "gap-1.5 rounded-full bg-accent font-medium text-muted-foreground",
                          state === "Scheduled" &&
                            "bg-orange-50 text-orange-700 dark:bg-orange-950 dark:text-orange-200",
                          state === "Published" &&
                            "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-200",
                        )}
                      >
                        <StatusIcon className="size-3.5" aria-hidden="true" />
                        {state}
                      </Badge>
                    </div>
                    <div className="col-start-2 row-start-1 xl:col-start-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Actions for ${challenge.title}`}
                          >
                            <MoreHorizontal className="size-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="end"
                          onCloseAutoFocus={event => {
                            if (openingEditor.current) {
                              event.preventDefault();
                              openingEditor.current = false;
                            }
                          }}
                        >
                          <DropdownMenuItem
                            onSelect={() => {
                              openingEditor.current = true;
                              onEdit(challenge);
                            }}
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                            Edit challenge
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </li>
                );
              })}
            </ul>
            {visible.length === 0 && (
              <p
                role="status"
                className="py-12 text-center text-sm text-muted-foreground"
              >
                {challenges.length
                  ? "No challenges match your filters."
                  : "No organization challenges yet. Create a weekly mission to get started."}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
