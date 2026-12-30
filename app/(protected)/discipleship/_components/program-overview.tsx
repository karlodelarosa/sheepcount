import {
  BookOpen,
  CalendarDays,
  User,
  ChartNoAxesColumnIncreasing,
  GraduationCap,
  ListChecks,
  Pencil,
  Plus,
  Tag,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type {
  DiscipleshipEnrollment,
  DiscipleshipMilestoneCompletion,
  DiscipleshipTrack,
  DiscipleshipMilestone,
} from "@/lib/supabase/discipleship";

type ProgramOverviewProps = {
  program: DiscipleshipTrack;
  milestones: DiscipleshipMilestone[];
  enrollments: DiscipleshipEnrollment[];
  completions: DiscipleshipMilestoneCompletion[];
  leaderName: string;
  onEdit: () => void;
  onManageMilestones: () => void;
  onEnroll: () => void;
};

export function ProgramOverview({
  program,
  milestones,
  enrollments,
  completions,
  leaderName,
  onEdit,
  onManageMilestones,
  onEnroll,
}: ProgramOverviewProps) {
  const enrollmentIds = new Set(enrollments.map(enrollment => enrollment.id));
  const completedByMilestone = new Map(
    milestones.map(milestone => [
      milestone.id,
      new Set(
        completions
          .filter(
            completion =>
              completion.milestoneId === milestone.id &&
              enrollmentIds.has(completion.enrollmentId),
          )
          .map(completion => completion.enrollmentId),
      ),
    ]),
  );
  const completedMilestones = Array.from(completedByMilestone.values()).reduce(
    (total, ids) => total + ids.size,
    0,
  );
  const overallProgress =
    milestones.length && enrollments.length
      ? Math.round(
          (completedMilestones / (milestones.length * enrollments.length)) *
            100,
        )
      : 0;
  const completedPeople = enrollments.filter(
    enrollment => enrollment.status === "completed",
  ).length;
  const milestoneLabel = `${milestones.length} milestone${milestones.length === 1 ? "" : "s"}`;
  const iconClass =
    "flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]";
  const cardClass = "rounded-2xl border-border/70 bg-card shadow-none";

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-6">
        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-start gap-4 space-y-0">
            <span className={iconClass}>
              <BookOpen className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <h2 className="text-xl font-semibold">Program Overview</h2>
              <CardDescription>
                {program.description ||
                  "Grow together through guided milestones."}
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              className="shrink-0 rounded-xl"
            >
              <Pencil className="size-4" />
              Edit
            </Button>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-3">
              {[
                {
                  label: "Duration",
                  value: program.duration || milestoneLabel,
                  icon: CalendarDays,
                },
                {
                  label: "Category",
                  value: program.category,
                  icon: GraduationCap,
                },
                {
                  label: "Program Leader",
                  value: leaderName,
                  icon: User,
                },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon
                    className="size-6 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words text-sm font-medium">
                      {value}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Program Milestones</h2>
              <CardDescription>
                The steps and practices for this discipleship program.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={onManageMilestones}
              className="rounded-xl text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
            >
              <Plus className="size-4" />
              Add Milestone
            </Button>
          </CardHeader>
          <CardContent>
            {milestones.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
                <BookOpen className="mx-auto mb-3 size-7 text-muted-foreground" />
                <p className="font-medium">Build your program</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add the first milestone to begin this discipleship journey.
                </p>
                <Button
                  variant="accent"
                  onClick={onManageMilestones}
                  className="mt-4"
                >
                  <Plus className="size-4" />
                  Add Milestone
                </Button>
              </div>
            ) : (
              <ol className="space-y-3">
                {milestones.map((milestone, index) => {
                  const completed =
                    completedByMilestone.get(milestone.id)?.size ?? 0;
                  return (
                    <li key={milestone.id}>
                      <button
                        type="button"
                        onClick={onManageMilestones}
                        className="flex w-full items-center gap-4 rounded-xl border border-border/70 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] sm:p-5"
                      >
                        <span className={`${iconClass} text-xl font-semibold`}>
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {milestone.name}
                          </span>
                          {milestone.description && (
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {milestone.description}
                            </span>
                          )}
                          {enrollments.length > 0 && (
                            <span className="mt-2 block text-xs text-muted-foreground">
                              {completed} of {enrollments.length} participants
                              completed
                            </span>
                          )}
                        </span>
                        <Badge
                          variant="secondary"
                          className="hidden shrink-0 rounded-full font-normal sm:inline-flex"
                        >
                          {completed === 0
                            ? "Not Started"
                            : completed === enrollments.length
                              ? "Completed"
                              : "In Progress"}
                        </Badge>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>

      <aside className="min-w-0 space-y-4" aria-label="Program summary">
        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
            <span className={iconClass}>
              <Users className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <h2 className="text-lg font-semibold">Enrollment</h2>
              <CardDescription>
                Manage participants for this program.
              </CardDescription>
            </div>
            <Button
              variant="accent"
              size="sm"
              onClick={onEnroll}
              className="rounded-xl"
            >
              <Plus className="size-4" />
              Add Participants
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">
              <strong className="mr-2 text-xl">{enrollments.length}</strong>
              Participants
            </p>
            <p className="text-xs text-muted-foreground">
              {completedPeople} completed this program
            </p>
          </CardContent>
        </Card>
        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
            <span className={iconClass}>
              <ChartNoAxesColumnIncreasing
                className="size-6"
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <h2 className="text-lg font-semibold">Program Progress</h2>
              <CardDescription>
                Overall progress of enrolled participants.
              </CardDescription>
            </div>
            <span className="text-lg font-semibold">{overallProgress}%</span>
          </CardHeader>
          <CardContent>
            <Progress
              value={overallProgress}
              aria-label="Overall program progress"
              className="bg-muted [&>div]:bg-[var(--accent-color)]"
            />
          </CardContent>
        </Card>
        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
            <span className={iconClass}>
              <BookOpen className="size-6" aria-hidden="true" />
            </span>
            <h2 className="flex-1 basis-32 text-lg font-semibold">
              Program Details
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              className="rounded-xl"
            >
              <Pencil className="size-4" />
              Edit
            </Button>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border/60 text-sm">
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <ListChecks className="size-4 text-muted-foreground" />
                  Duration
                </dt>
                <dd className="break-words">
                  {program.duration || milestoneLabel}
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <CalendarDays className="size-4 text-muted-foreground" />
                  Schedule
                </dt>
                <dd className="break-words">{program.schedule || "—"}</dd>
              </div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <User className="size-4 text-muted-foreground" />
                  Program Leader
                </dt>
                <dd className="break-words">{leaderName}</dd>
              </div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <ListChecks className="size-4 text-muted-foreground" />
                  Status
                </dt>
                <dd>
                  {
                    {
                      not_started: "Not yet started",
                      active: "In Progress",
                      finished: "Finished",
                    }[program.status]
                  }
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <Tag className="size-4 text-muted-foreground" />
                  Category
                </dt>
                <dd>
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
                  >
                    {program.category}
                  </Badge>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
