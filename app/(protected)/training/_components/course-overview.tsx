import {
  BookOpen,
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
  PersonCourseProgress,
  TrainingCourse,
  TrainingCourseModule,
} from "@/lib/supabase/training";

type CourseOverviewProps = {
  course: TrainingCourse;
  modules: TrainingCourseModule[];
  enrollments: PersonCourseProgress[];
  onEdit: () => void;
  onManageModules: () => void;
  onEnroll: () => void;
};

export function CourseOverview({
  course,
  modules,
  enrollments,
  onEdit,
  onManageModules,
  onEnroll,
}: CourseOverviewProps) {
  const completedModules = enrollments.reduce(
    (total, enrollment) =>
      total +
      modules.filter(module =>
        enrollment.completedModuleIds.includes(module.id),
      ).length,
    0,
  );
  const overallProgress =
    modules.length && enrollments.length
      ? Math.round(
          (completedModules / (modules.length * enrollments.length)) * 100,
        )
      : 0;
  const completedPeople = enrollments.filter(
    enrollment => enrollment.status === "completed",
  ).length;
  const moduleLabel = `${modules.length} module${modules.length === 1 ? "" : "s"}`;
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
              <h2 className="text-xl font-semibold">Course Overview</h2>
              <CardDescription>
                {course.description ||
                  "Sequential training to prepare your team for ministry."}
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
                { label: "Duration", value: moduleLabel, icon: ListChecks },
                {
                  label: "Category",
                  value: course.category,
                  icon: GraduationCap,
                },
                {
                  label: "Participants",
                  value: enrollments.length,
                  icon: Users,
                },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon
                    className="size-6 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <div>
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="mt-1 text-sm font-medium">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold">Training Modules</h2>
              <CardDescription>
                The sequential topics for this course.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              onClick={onManageModules}
              className="rounded-xl text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
            >
              <Plus className="size-4" />
              Add Module
            </Button>
          </CardHeader>
          <CardContent>
            {modules.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-5 py-10 text-center">
                <BookOpen className="mx-auto mb-3 size-7 text-muted-foreground" />
                <p className="font-medium">Build your course</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add the first module to start preparing your team.
                </p>
                <Button
                  variant="accent"
                  onClick={onManageModules}
                  className="mt-4"
                >
                  <Plus className="size-4" />
                  Add Module
                </Button>
              </div>
            ) : (
              <ol className="space-y-3">
                {modules.map((module, index) => {
                  const completed = enrollments.filter(enrollment =>
                    enrollment.completedModuleIds.includes(module.id),
                  ).length;
                  return (
                    <li key={module.id}>
                      <button
                        type="button"
                        onClick={onManageModules}
                        className="flex w-full items-center gap-4 rounded-xl border border-border/70 p-4 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] sm:p-5"
                      >
                        <span className={`${iconClass} text-xl font-semibold`}>
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">
                            {module.name}
                          </span>
                          {module.description && (
                            <span className="mt-1 block text-sm text-muted-foreground">
                              {module.description}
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

      <aside className="min-w-0 space-y-4" aria-label="Course summary">
        <Card className={cardClass}>
          <CardHeader className="flex flex-row flex-wrap items-center gap-3 space-y-0">
            <span className={iconClass}>
              <Users className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 basis-40 space-y-1">
              <h2 className="text-lg font-semibold">Enrollment</h2>
              <CardDescription>
                Manage participants for this course.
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
              {completedPeople} completed this course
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
              <h2 className="text-lg font-semibold">Course Progress</h2>
              <CardDescription>
                Overall progress of enrolled participants.
              </CardDescription>
            </div>
            <span className="text-lg font-semibold">{overallProgress}%</span>
          </CardHeader>
          <CardContent>
            <Progress
              value={overallProgress}
              aria-label="Overall course progress"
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
              Course Details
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
                <dd>{moduleLabel}</dd>
              </div>
              <div className="grid grid-cols-2 gap-4 py-3">
                <dt className="flex items-center gap-3">
                  <GraduationCap className="size-4 text-muted-foreground" />
                  Learning order
                </dt>
                <dd>Sequential</dd>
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
                    {course.category}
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
