"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  GraduationCap,
  ListChecks,
  UserPlus,
  Users,
  BadgeCheck,
} from "lucide-react";
import { useTraining } from "@/lib/training";
import { AddTrainingCourseDialog } from "./_components/add-training-event-dialog";
import { EnrollTrainingDialog } from "./_components/record-training-complete-dialog";

import { DirectoryTitleCard } from "@/components/ui/directory-page-header";
import {
  CollectionToolbar,
  CollectionLoading,
} from "@/components/ui/directory-page-header/collection-toolbar";
import { DashboardMetricCard } from "@/components/dashboard-metric-card";
export function TrainingView() {
  const {
    courses,
    hydrated,
    getCourseModules,
    getCourseEnrollmentCount,
    progress,
  } = useTraining();
  const [isAddCourseOpen, setIsAddCourseOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [isEnrollDialogOpen, setIsEnrollDialogOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [view, setView] = useState<"cards" | "list">("cards");
  const filteredCourses = courses.filter(
    course =>
      (category === "all" || course.category === category) &&
      `${course.name} ${course.description} ${course.category}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  if (!hydrated) return <CollectionLoading />;

  return (
    <div className="space-y-6">
      <DirectoryTitleCard
        title="Training Academy"
        description="Competency-based courses with sequential modules"
        icon={GraduationCap}
        action={{
          label: "Add Course",
          icon: Plus,
          onClick: () => setIsAddCourseOpen(true),
        }}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <DashboardMetricCard
          icon={GraduationCap}
          label="Courses"
          value={courses.length}
        />
        <DashboardMetricCard
          icon={ListChecks}
          label="Modules"
          value={courses.reduce(
            (sum, course) => sum + getCourseModules(course.id).length,
            0,
          )}
        />
        <DashboardMetricCard
          icon={Users}
          label="Enrollments"
          value={courses.reduce(
            (sum, course) => sum + getCourseEnrollmentCount(course.id),
            0,
          )}
        />
      </div>
      <CollectionToolbar
        label="training courses"
        search={search}
        onSearch={setSearch}
        filter={category}
        onFilter={setCategory}
        options={[
          { value: "all", label: "All categories" },
          ...Array.from(new Set(courses.map(course => course.category))).map(
            value => ({ value, label: value }),
          ),
        ]}
        count={filteredCourses.length}
        view={view}
        onView={setView}
      />
      <p className="text-sm text-muted-foreground">
        Open a course to manage sequential modules, enroll people, and track
        completion badges.
      </p>
      <div
        className={
          view === "cards"
            ? "grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3"
            : "grid grid-cols-1 gap-5"
        }
      >
        {filteredCourses.map(course => {
          const modules = getCourseModules(course.id);
          const enrollments = getCourseEnrollmentCount(course.id);
          const completedCount = progress.filter(
            p => p.courseId === course.id && p.status === "completed",
          ).length;

          return (
            <article
              key={course.id}
              className="relative flex h-full min-w-0 flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Badge
                    variant="secondary"
                    className="max-w-full whitespace-normal break-words rounded-full bg-[var(--accent-color-soft)] px-3 py-1 text-[11px] font-semibold uppercase text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
                  >
                    {course.category}
                  </Badge>
                  <h3 className="mt-2 break-words text-xl font-bold tracking-tight text-foreground">
                    <Link
                      href={`/training/${course.id}`}
                      className="rounded-sm after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:outline-none after:focus-visible:ring-2 after:focus-visible:ring-[var(--accent-color)]"
                    >
                      {course.name}
                    </Link>
                  </h3>
                  {course.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {course.description}
                    </p>
                  )}
                </div>
                <span className="shrink-0 rounded-xl bg-[var(--accent-color-soft)] p-2.5 text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
                  <GraduationCap className="size-5" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-auto pt-6">
                <div className="flex flex-wrap items-center gap-5 border-t border-border/60 pt-5">
                  <dl className="grid min-w-0 flex-1 basis-64 grid-cols-3 gap-4">
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <ListChecks
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        Modules
                      </dt>
                      <dd className="mt-1 text-sm font-semibold tabular-nums">
                        {modules.length}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <Users className="size-4 shrink-0" aria-hidden="true" />
                        Enrolled
                      </dt>
                      <dd className="mt-1 text-sm font-semibold tabular-nums">
                        {enrollments}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                        <BadgeCheck
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        Completed
                      </dt>
                      <dd className="mt-1 text-sm font-semibold tabular-nums">
                        {completedCount}
                      </dd>
                    </div>
                  </dl>
                  <Button
                    size="sm"
                    aria-label={`Enroll people in ${course.name}`}
                    onClick={e => {
                      e.stopPropagation();
                      setSelectedCourseId(course.id);
                      setIsEnrollDialogOpen(true);
                    }}
                    className="relative z-10 min-h-10 gap-2 rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]"
                  >
                    <UserPlus className="size-4" aria-hidden="true" />
                    Enroll
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {filteredCourses.length === 0 && (
        <div className="text-center py-12 text-slate-500 dark:text-zinc-500">
          <GraduationCap className="w-12 h-12 mx-auto mb-4 text-slate-300 dark:text-zinc-700" />
          <p>
            {courses.length
              ? "No courses match your filters"
              : "No training courses yet"}
          </p>
        </div>
      )}

      <AddTrainingCourseDialog
        open={isAddCourseOpen}
        onOpenChange={setIsAddCourseOpen}
      />

      <EnrollTrainingDialog
        open={isEnrollDialogOpen}
        onOpenChange={setIsEnrollDialogOpen}
        courseId={selectedCourseId}
      />
    </div>
  );
}
