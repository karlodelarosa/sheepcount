"use client";

import type { ReactNode } from "react";
import { BookOpen, ChevronDown, ChevronRight, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTraining } from "@/lib/training";
import { useWorkerOnboarding } from "@/lib/worker-onboarding-context";

export function OnboardingProgramPanels({
  onConfigure,
  children,
}: {
  onConfigure: () => void;
  children: ReactNode;
}) {
  const { courses, modules } = useTraining();
  const { config, isAdmin } = useWorkerOnboarding();
  const course = courses.find(item => item.id === config?.courseId);
  const courseModules = modules
    .filter(module => module.courseId === config?.courseId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (!config) {
    return (
      <Card className="border-dashed border-[var(--accent-color-border)] bg-[var(--accent-color-soft)]">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <BookOpen className="size-9 text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]" />
          <div>
            <h2 className="font-semibold text-slate-950 dark:text-white">
              Onboarding program is not configured
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400">
              {isAdmin
                ? "Choose a Training Academy course to begin onboarding workers."
                : "An administrator needs to choose a Training Academy course."}
            </p>
          </div>
          {isAdmin && (
            <Button
              onClick={onConfigure}
              className="bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)] focus-visible:ring-[var(--accent-color)]"
            >
              <Settings className="mr-2 size-4" />
              Configure program
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <section className="relative isolate flex flex-col gap-4 overflow-hidden rounded-2xl border border-[var(--accent-color-border)] bg-gradient-to-br from-card to-[var(--accent-color-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="pointer-events-none absolute -bottom-40 -right-20 -z-10 h-52 w-[36rem] rounded-[50%] bg-[var(--accent-color-soft)]" />
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
            <BookOpen className="size-7" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight text-foreground">
              Worker Onboarding Program
            </h2>
            <p className="mt-1 text-base font-medium text-muted-foreground">
              {course?.name ?? "Configured Training Academy course"}
            </p>
          </div>
        </div>
        {isAdmin && (
          <Button
            variant="outline"
            onClick={onConfigure}
            className="h-11 shrink-0 gap-2 rounded-xl bg-card px-4"
          >
            <Settings className="size-4" aria-hidden="true" />
            Change Program
          </Button>
        )}
      </section>

      <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)]">
        <Card className="min-w-0 gap-0 rounded-2xl border-border/80 shadow-none">
          <div className="px-5 pb-4 pt-5">
            <h3 className="text-lg font-bold tracking-tight text-foreground">
              Program Modules ({courseModules.length})
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              The sequential topics for this onboarding program.
            </p>
          </div>
          <CardContent className="px-5">
            {courseModules.length === 0 ? (
              <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                This course no longer has modules. Add modules in Training
                Academy.
              </p>
            ) : (
              <>
                <ol className="divide-y divide-border/60 border-y border-border/60">
                  {courseModules.slice(0, 4).map((module, index) => (
                    <ProgramModule
                      key={module.id}
                      module={module}
                      number={index + 1}
                    />
                  ))}
                </ol>
                {courseModules.length > 4 && (
                  <details className="group mt-3">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-xl bg-muted/60 px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] [&::-webkit-details-marker]:hidden">
                      <ChevronDown
                        className="size-4 transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                      <span className="group-open:hidden">
                        Show all {courseModules.length} modules
                      </span>
                      <span className="hidden group-open:inline">
                        Show fewer modules
                      </span>
                    </summary>
                    <ol start={5} className="mt-3 divide-y divide-border/60">
                      {courseModules.slice(4).map((module, index) => (
                        <ProgramModule
                          key={module.id}
                          module={module}
                          number={index + 5}
                        />
                      ))}
                    </ol>
                  </details>
                )}
              </>
            )}
          </CardContent>
        </Card>
        {children}
      </div>
    </div>
  );
}

function ProgramModule({
  module,
  number,
}: {
  module: { name: string; description?: string | null };
  number: number;
}) {
  return (
    <li>
      <details className="group/module">
        <summary className="flex min-h-20 cursor-pointer list-none items-center gap-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-color)] [&::-webkit-details-marker]:hidden">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-base font-semibold text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
            {number}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">{module.name}</p>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {module.description || "View module details"}
            </p>
          </div>
          <ChevronRight
            className="size-5 shrink-0 text-muted-foreground transition-transform group-open/module:rotate-90"
            aria-hidden="true"
          />
        </summary>
        <p className="pb-4 pl-[3.25rem] text-sm leading-relaxed text-muted-foreground">
          {module.description ||
            "No description has been added for this module."}
        </p>
      </details>
    </li>
  );
}
