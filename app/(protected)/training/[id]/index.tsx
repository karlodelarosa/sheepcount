"use client";

import { PageSkeleton } from "@/components/page-skeleton";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PersonSelect } from "@/components/person-select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { CourseOverview } from "../_components/course-overview";
import {
  ArrowLeft,
  Award,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  ChevronRight,
  Users,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings,
  TrendingUp,
  Trash2,
  X,
} from "lucide-react";
import { usePeople } from "@/lib/people";
import { useTraining } from "@/lib/training";
import { ConfirmDeleteDialog } from "@/app/(protected)/work-ministry/_components/confirm-delete-dialog";

interface CourseDetailsProps {
  courseId: string;
  onBack: () => void;
  initialPersonId?: string;
  initialTab?: string;
}

export function CourseDetails({
  courseId,
  onBack,
  initialPersonId,
  initialTab,
}: CourseDetailsProps) {
  const { people } = usePeople();
  const {
    courses,
    hydrated,
    isSaving,
    updateCourse,
    removeCourse,
    enrollPersonInCourse,
    removeEnrollment,
    addModule,
    removeModuleById,
    moveModule,
    updateModuleProgress,
    getCourseModules,
    getCourseProgressRows,
  } = useTraining();

  const [activeTab, setActiveTab] = useState(
    initialTab === "progress" ? "progress" : "overview",
  );
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const [newPersonId, setNewPersonId] = useState("");
  const [selectedProgressId, setSelectedProgressId] = useState("");
  const [moduleName, setModuleName] = useState("");
  const [moduleDescription, setModuleDescription] = useState("");
  const [mondayMissionAction, setMondayMissionAction] = useState("");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editInitialized, setEditInitialized] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deepLinkApplied, setDeepLinkApplied] = useState(false);

  const course = courses.find(c => c.id === courseId);
  const courseModules = useMemo(
    () => getCourseModules(courseId),
    [getCourseModules, courseId],
  );
  const courseProgress = useMemo(
    () => getCourseProgressRows(courseId),
    [getCourseProgressRows, courseId],
  );

  const enrollmentRows = useMemo(
    () =>
      courseProgress.map(row => {
        const moduleCount = courseModules.length;
        const completed = row.completedModuleIds.length;
        const progressPercent =
          moduleCount > 0 ? Math.round((completed / moduleCount) * 100) : 0;
        return {
          ...row,
          person: people.find(p => p.id === row.personId),
          progressPercent,
          completed,
          total: moduleCount,
        };
      }),
    [courseProgress, people, courseModules.length],
  );

  const activeProgressId = selectedProgressId || enrollmentRows[0]?.id || "";

  const activeEnrollment = enrollmentRows.find(e => e.id === activeProgressId);

  useEffect(() => {
    if (deepLinkApplied || !initialPersonId || enrollmentRows.length === 0)
      return;
    const enrollment = enrollmentRows.find(
      row => row.personId === initialPersonId,
    );
    if (enrollment) {
      setSelectedProgressId(enrollment.id);
      setActiveTab("progress");
    }
    setDeepLinkApplied(true);
  }, [deepLinkApplied, enrollmentRows, initialPersonId]);

  const enrolledPersonIds = useMemo(
    () => new Set(courseProgress.map(e => e.personId)),
    [courseProgress],
  );

  const availablePeople = useMemo(
    () => people.filter(p => !enrolledPersonIds.has(p.id)),
    [people, enrolledPersonIds],
  );

  const openProgressForEnrollment = (progressId: string) => {
    setSelectedProgressId(progressId);
    setActiveTab("progress");
  };

  const handleEnroll = async () => {
    if (!newPersonId) return;
    const result = await enrollPersonInCourse({
      courseId,
      personId: newPersonId,
    });
    if (result) {
      setIsEnrollOpen(false);
      setNewPersonId("");
      setSelectedProgressId(result.id);
      setActiveTab("progress");
    }
  };

  const handleAddModule = async () => {
    if (!moduleName.trim()) return;
    const result = await addModule({
      courseId,
      name: moduleName,
      description: moduleDescription,
    });
    if (result) {
      setModuleName("");
      setModuleDescription("");
    }
  };

  const handleCompleteNextModule = async (moduleId: string) => {
    if (!activeEnrollment) return;
    await updateModuleProgress({
      personId: activeEnrollment.personId,
      courseId,
      progressId: activeEnrollment.id,
      moduleId,
      mondayMissionAction,
    });
    setMondayMissionAction("");
  };

  useEffect(() => {
    if (!course || editInitialized) return;
    setEditName(course.name);
    setEditDescription(course.description);
    setEditInitialized(true);
  }, [course, editInitialized]);

  const handleSaveCourse = async () => {
    if (!editName.trim()) return;
    await updateCourse({
      courseId,
      name: editName,
      description: editDescription,
    });
  };

  const handleDeleteCourse = async () => {
    const success = await removeCourse(courseId);
    if (success) {
      setIsDeleteDialogOpen(false);
      onBack();
    }
  };

  const nextModule = activeEnrollment
    ? courseModules.find(
        m => !activeEnrollment.completedModuleIds.includes(m.id),
      )
    : undefined;

  const DualModePrimaryButtonClass =
    "rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]";
  const DualModeInputClass =
    "rounded-lg bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white dark:placeholder:text-zinc-500";
  const DualModeMemberAvatarClass =
    "from-slate-900 to-slate-700 dark:from-purple-700 dark:to-purple-500";

  if (!hydrated) {
    return <PageSkeleton message="Loading course..." />;
  }

  if (!course) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            className="rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-slate-900 dark:text-white">Course Not Found</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-2 border-b border-border/60 pb-4 text-sm text-muted-foreground"
      >
        <Link
          href="/training"
          className="shrink-0 font-medium text-foreground hover:underline"
        >
          Training Academy
        </Link>
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        <Link href="/training" className="shrink-0 hover:underline">
          Courses
        </Link>
        <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
        <span aria-current="page" className="truncate text-foreground">
          {course.name}
        </span>
      </nav>
      <header className="relative flex flex-wrap items-center justify-between gap-5 py-2">
        <div className="flex min-w-0 flex-1 basis-full items-center gap-4 sm:basis-auto">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="Back to Training Academy"
            className="shrink-0 rounded-xl"
          >
            <ArrowLeft className="size-4" />
          </Button>
          <span className="hidden size-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)] sm:flex">
            <GraduationCap className="size-8" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
              {course.name}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              {course.description || "Training course"}
            </p>
          </div>
        </div>
        <Button
          variant="accent"
          onClick={() => setActiveTab("manage")}
          className="rounded-xl"
        >
          <Users className="size-4" />
          Manage
        </Button>
      </header>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList>
          <TabsTrigger value="overview">
            <LayoutDashboard className="w-4 h-4 mr-1.5 hidden sm:inline" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="manage">
            <ListChecks className="w-4 h-4 mr-1.5 hidden sm:inline" />
            Modules{" "}
            <Badge variant="secondary" className="rounded-full">
              {courseModules.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="participants">
            <Users className="size-4" />
            Participants{" "}
            <Badge variant="secondary" className="rounded-full">
              {enrollmentRows.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="progress">
            <TrendingUp className="w-4 h-4 mr-1.5 hidden sm:inline" />
            Progress
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="w-4 h-4 mr-1.5 hidden sm:inline" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-0">
          <CourseOverview
            course={course}
            modules={courseModules}
            enrollments={courseProgress}
            onEdit={() => setActiveTab("settings")}
            onManageModules={() => setActiveTab("manage")}
            onEnroll={() => setIsEnrollOpen(true)}
          />
        </TabsContent>
        <TabsContent value="participants" className="mt-0 space-y-4">
          <div className="flex justify-end">
            <Button variant="accent" onClick={() => setIsEnrollOpen(true)}>
              <Plus className="size-4" />
              Add Participants
            </Button>
          </div>
          <Card className="border-slate-200/60 bg-white dark:border-zinc-700/60 dark:bg-zinc-800">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white">
                Enrollments
              </CardTitle>
              <CardDescription className="text-slate-600 dark:text-zinc-400">
                People in this course — click to view their progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              {enrollmentRows.length === 0 ? (
                <p className="text-center text-slate-500 dark:text-zinc-400 py-8">
                  No enrollments yet. Add a person to get started.
                </p>
              ) : (
                <div className="space-y-3">
                  {enrollmentRows.map(row => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-zinc-700 hover:bg-slate-50 dark:hover:bg-zinc-800/80 cursor-pointer transition-colors"
                      onClick={() => openProgressForEnrollment(row.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg bg-gradient-to-br ${DualModeMemberAvatarClass} flex items-center justify-center`}
                        >
                          <span className="text-white text-sm">
                            {row.person?.name.charAt(0) ?? "?"}
                          </span>
                        </div>
                        <div>
                          <p className="text-slate-900 dark:text-white font-medium">
                            {row.person?.name ?? "Unknown"}
                          </p>
                          <p className="text-sm text-slate-500 dark:text-zinc-500">
                            Enrolled{" "}
                            {new Date(row.enrolledDate).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          {row.status === "completed" ? (
                            <>
                              <Badge className="rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-white border-0 mb-1">
                                <Award className="w-3 h-3 mr-1 inline" />
                                Badge earned
                              </Badge>
                              <p className="text-xs text-slate-500 dark:text-zinc-500">
                                {row.completedAt
                                  ? new Date(
                                      row.completedAt,
                                    ).toLocaleDateString()
                                  : "Completed"}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-900 dark:text-white font-medium">
                                {row.progressPercent}%
                              </p>
                              <p className="text-xs text-slate-500 dark:text-zinc-500">
                                {row.completed}/{row.total} modules
                              </p>
                            </>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-500"
                          onClick={e => {
                            e.stopPropagation();
                            void removeEnrollment(row.id);
                          }}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="mt-0">
          <Card className="border-slate-200/60 bg-white dark:border-zinc-700/60 dark:bg-zinc-800">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white flex items-center gap-2">
                <ListChecks className="w-5 h-5" />
                Manage Modules
              </CardTitle>
              <CardDescription className="text-slate-600 dark:text-zinc-400">
                Add, reorder, or remove modules — learners complete them in
                order
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4 p-4 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/30">
                <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Add new module
                </p>
                <div className="space-y-2">
                  <Label>Module name *</Label>
                  <Input
                    value={moduleName}
                    onChange={e => setModuleName(e.target.value)}
                    placeholder="e.g., Introduction to leadership"
                    className={DualModeInputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description (optional)</Label>
                  <Textarea
                    value={moduleDescription}
                    onChange={e => setModuleDescription(e.target.value)}
                    placeholder="What does this module cover?"
                    className={DualModeInputClass}
                    rows={2}
                  />
                </div>
                <Button
                  onClick={() => void handleAddModule()}
                  disabled={!moduleName.trim() || isSaving}
                  className={DualModePrimaryButtonClass}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Module
                </Button>
              </div>

              {courseModules.length === 0 ? (
                <p className="text-center text-slate-500 dark:text-zinc-400 py-8">
                  No modules yet. Add your first one above.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                    Course modules ({courseModules.length})
                  </p>
                  {courseModules.map((module, index) => (
                    <div
                      key={module.id}
                      className="flex items-start gap-2 p-3 rounded-lg border border-slate-200 dark:border-zinc-700"
                    >
                      <span className="text-sm text-slate-400 dark:text-zinc-500 w-6 pt-0.5 shrink-0">
                        {index + 1}.
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-900 dark:text-white font-medium">
                          {module.name}
                        </p>
                        {module.description && (
                          <p className="text-sm text-slate-500 dark:text-zinc-500 mt-0.5">
                            {module.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={isSaving || index === 0}
                          onClick={() =>
                            void moveModule(courseId, module.id, "up")
                          }
                        >
                          <ChevronUp className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          disabled={
                            isSaving || index === courseModules.length - 1
                          }
                          onClick={() =>
                            void moveModule(courseId, module.id, "down")
                          }
                        >
                          <ChevronDown className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-slate-400 hover:text-red-500"
                          disabled={isSaving}
                          onClick={() => void removeModuleById(module.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="progress" className="mt-0">
          <Card className="border-slate-200/60 bg-white dark:border-zinc-700/60 dark:bg-zinc-800">
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-slate-900 dark:text-white flex items-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    Module Progress
                  </CardTitle>
                  <CardDescription className="text-slate-600 dark:text-zinc-400">
                    Mark modules complete for an enrolled person
                  </CardDescription>
                </div>
                {enrollmentRows.length > 0 && (
                  <SearchableSelect
                    value={activeProgressId}
                    onValueChange={setSelectedProgressId}
                    placeholder="Select person"
                    triggerClassName={`w-full sm:w-56 ${DualModeInputClass}`}
                    options={enrollmentRows.map(row => ({
                      value: row.id,
                      label: row.person?.name ?? "Unknown",
                      keywords: row.person?.name,
                    }))}
                    searchPlaceholder="Search people..."
                  />
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!activeEnrollment ? (
                <p className="text-center text-slate-500 dark:text-zinc-400 py-8">
                  Enroll someone to track their module progress.
                </p>
              ) : (
                <div className="space-y-4">
                  {activeEnrollment.status === "completed" && (
                    <div className="flex items-center gap-3 p-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800/50 dark:bg-amber-950/30">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-medium text-amber-900 dark:text-amber-200">
                          Badge earned
                        </p>
                        <p className="text-sm text-amber-800/80 dark:text-amber-300/80">
                          {course.name} completed
                          {activeEnrollment.completedAt &&
                            ` on ${new Date(activeEnrollment.completedAt).toLocaleDateString()}`}
                          . This badge appears on their person profile.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="p-4 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50/50 dark:bg-zinc-900/30">
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className={`w-10 h-10 rounded-lg bg-gradient-to-br ${DualModeMemberAvatarClass} flex items-center justify-center`}
                      >
                        <span className="text-white">
                          {activeEnrollment.person?.name.charAt(0) ?? "?"}
                        </span>
                      </div>
                      <div>
                        <p className="text-slate-900 dark:text-white font-medium">
                          {activeEnrollment.person?.name}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-zinc-500">
                          {activeEnrollment.completed}/{activeEnrollment.total}{" "}
                          modules · {activeEnrollment.progressPercent}%
                        </p>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-zinc-700 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-purple-500 to-purple-700 transition-all"
                        style={{
                          width: `${activeEnrollment.progressPercent}%`,
                        }}
                      />
                    </div>
                  </div>

                  {courseModules.length === 0 ? (
                    <p className="text-slate-500 dark:text-zinc-400 text-center py-4">
                      No modules defined yet.{" "}
                      <button
                        type="button"
                        className="text-purple-600 dark:text-purple-400 underline"
                        onClick={() => setActiveTab("manage")}
                      >
                        Add modules
                      </button>{" "}
                      in the Manage tab first.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {courseModules.map(module => {
                        const isComplete =
                          activeEnrollment.completedModuleIds.includes(
                            module.id,
                          );
                        const isNext = nextModule?.id === module.id;

                        return (
                          <div
                            key={module.id}
                            className="flex items-start gap-3 p-3 rounded-lg border border-slate-200 dark:border-zinc-700"
                          >
                            <Checkbox
                              checked={isComplete}
                              disabled={
                                isSaving ||
                                isComplete ||
                                activeEnrollment.status === "completed" ||
                                !isNext
                              }
                              onCheckedChange={() =>
                                void handleCompleteNextModule(module.id)
                              }
                              className="mt-0.5"
                            />
                            <div className="flex-1">
                              <p
                                className={
                                  isComplete
                                    ? "text-slate-500 line-through dark:text-zinc-500"
                                    : "text-slate-900 dark:text-white"
                                }
                              >
                                {module.name}
                              </p>
                              {module.description && (
                                <p className="text-sm text-slate-500 dark:text-zinc-500 mt-0.5">
                                  {module.description}
                                </p>
                              )}
                              {isNext &&
                                activeEnrollment.status !== "completed" && (
                                  <div className="mt-3 space-y-2">
                                    <Label className="text-xs">
                                      Monday Mission Action (optional)
                                    </Label>
                                    <Textarea
                                      value={mondayMissionAction}
                                      onChange={e =>
                                        setMondayMissionAction(e.target.value)
                                      }
                                      placeholder="How will they apply this at work this week?"
                                      className={DualModeInputClass}
                                      rows={2}
                                    />
                                  </div>
                                )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-0">
          <Card className="border-slate-200/60 bg-white dark:border-zinc-700/60 dark:bg-zinc-800">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-white flex items-center gap-2">
                <Settings className="w-5 h-5" />
                Course Details
              </CardTitle>
              <CardDescription className="text-slate-600 dark:text-zinc-400">
                Update course information or remove this training
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className={DualModeInputClass}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={editDescription}
                    onChange={e => setEditDescription(e.target.value)}
                    className={DualModeInputClass}
                    rows={3}
                  />
                </div>
                <Button
                  onClick={() => void handleSaveCourse()}
                  disabled={!editName.trim() || isSaving}
                  className={DualModePrimaryButtonClass}
                >
                  Save Changes
                </Button>
              </div>

              <div className="border-t border-slate-200 dark:border-zinc-700 pt-6 space-y-3">
                <p className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                  Danger zone
                </p>
                <p className="text-sm text-slate-500 dark:text-zinc-500">
                  {course.isDefault
                    ? "Built-in courses cannot be removed."
                    : "Removing this course will hide it from the training list and remove it from participant profiles."}
                </p>
                <Button
                  variant="outline"
                  onClick={() => setIsDeleteDialogOpen(true)}
                  disabled={course.isDefault || isSaving}
                  className="rounded-lg border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Course
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <Dialog open={isEnrollOpen} onOpenChange={setIsEnrollOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Participants</DialogTitle>
            <DialogDescription>
              Enroll someone in {course.name} to begin tracking their module
              progress.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Person</Label>
              <PersonSelect
                people={availablePeople}
                value={newPersonId}
                onValueChange={setNewPersonId}
                placeholder="Choose a person"
                triggerClassName={DualModeInputClass}
                formatLabel={person =>
                  person.householdName
                    ? `${person.name} · ${person.householdName}`
                    : person.name
                }
              />
            </div>
            <Button
              onClick={() => void handleEnroll()}
              disabled={!newPersonId || isSaving}
              className={`w-full ${DualModePrimaryButtonClass}`}
            >
              Enroll
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <ConfirmDeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Delete training course?"
        description={`"${course.name}" will be removed from the training list and hidden from participant profiles.`}
        confirmLabel="Delete Course"
        onConfirm={handleDeleteCourse}
        isLoading={isSaving}
      />
    </div>
  );
}
