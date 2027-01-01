"use client";
import {
  Award,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import type {
  ManagedRewards,
  RewardRule,
} from "@/lib/supabase/circles-rewards";
export function RewardsPanel({
  data,
  loading = false,
  busy = false,
  error = "",
  onRefresh,
  onToggle,
  onCreate,
  onEdit,
}: {
  data: ManagedRewards | null;
  loading?: boolean;
  busy?: boolean;
  error?: string;
  onRefresh: () => void;
  onToggle: (enabled: boolean, personal: boolean) => void;
  onCreate: () => void;
  onEdit: (rule: RewardRule) => void;
}) {
  return (
    <div className="space-y-4">
      <Card className="h-full gap-5">
        <CardHeader className="flex flex-col gap-4 p-4 pb-0 xl:flex-row xl:items-center xl:justify-between lg:p-5 lg:pb-0">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-[var(--accent-color)]">
              <Award className="size-9" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold leading-tight">
                Personal rewards &amp; milestones
              </h2>
              <CardDescription className="text-sm">
                Celebrate progress with organization rewards and private,
                self-chosen treats in Circles.
              </CardDescription>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={loading || busy}
              onClick={onRefresh}
            >
              <RefreshCw aria-hidden="true" />
              Refresh
            </Button>
            <Button
              size="sm"
              disabled={
                loading || busy || Boolean(error) || !data?.levels.length
              }
              onClick={onCreate}
            >
              <Plus aria-hidden="true" />
              Create reward
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-5 px-4 [&:last-child]:pb-4 lg:px-5 lg:[&:last-child]:pb-5">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              Could not load rewards. {error}
            </p>
          )}
          {loading && (
            <p role="status" className="text-sm text-muted-foreground">
              Loading rewards…
            </p>
          )}
          {data && !error && (
            <>
              <div className="divide-y rounded-xl border px-4">
                <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.25rem] items-center gap-x-3 gap-y-1 py-3 sm:flex sm:gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-[var(--accent-color)]">
                    <Layers className="size-6" aria-hidden="true" />
                  </span>
                  <div className="contents sm:block sm:min-w-0 sm:flex-1">
                    <label
                      htmlFor="circles-rewards-enabled"
                      className="text-sm font-semibold"
                    >
                      Levels and rewards
                    </label>
                    <p
                      id="circles-rewards-help"
                      className="col-span-3 mt-1 text-sm text-muted-foreground"
                    >
                      Controls profile levels and milestones. The reward shop
                      has its own settings. Turning this off keeps everyone’s
                      earned rewards and progress.
                    </p>
                  </div>
                  <Switch
                    className="col-start-3 row-start-1"
                    id="circles-rewards-enabled"
                    aria-describedby="circles-rewards-help"
                    checked={data.enabled}
                    disabled={busy || loading}
                    onCheckedChange={value =>
                      onToggle(value, data.personal_enabled)
                    }
                  />
                </div>
                <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_2.25rem] items-center gap-x-3 gap-y-1 py-3 sm:flex sm:gap-4">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-[var(--accent-color)]">
                    <UserRound className="size-6" aria-hidden="true" />
                  </span>
                  <div className="contents sm:block sm:min-w-0 sm:flex-1">
                    <label
                      htmlFor="circles-personal-rewards"
                      className="text-sm font-semibold"
                    >
                      Allow personal reward setup
                    </label>
                    <p
                      id="circles-personal-help"
                      className="col-span-3 mt-1 text-sm text-muted-foreground"
                    >
                      Members set their own treats in Circles. Their reward
                      names and history stay private.
                    </p>
                  </div>
                  <Switch
                    className="col-start-3 row-start-1"
                    id="circles-personal-rewards"
                    aria-describedby="circles-personal-help"
                    checked={data.personal_enabled}
                    disabled={busy || loading}
                    onCheckedChange={value => onToggle(data.enabled, value)}
                  />
                </div>
              </div>
              {!data.enabled && (
                <p className="rounded-lg bg-muted p-3 text-sm">
                  Levels and rewards are off. You can prepare rules now and
                  enable them when ready.
                </p>
              )}
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Organization rewards</h3>
                <p className="text-sm text-muted-foreground">
                  Rewards unlock for future progress. Every matching reward
                  counts when rules overlap.
                </p>
                {data.rules.length ? (
                  <div className="overflow-hidden rounded-xl border">
                    <Table
                      aria-label="Organization rewards"
                      className="min-w-[640px]"
                    >
                      <TableHeader className="bg-muted/60 [&_tr]:border-0">
                        <TableRow className="hover:bg-transparent">
                          <TableHead scope="col" className="w-40 px-4">
                            Level
                          </TableHead>
                          <TableHead scope="col" className="w-32">
                            Status
                          </TableHead>
                          <TableHead scope="col">Reward</TableHead>
                          <TableHead scope="col" className="w-28 px-4">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {data.rules.map(rule => (
                          <TableRow key={rule.id}>
                            <TableCell className="px-4">
                              <span className="inline-flex items-center gap-3 rounded-xl bg-[var(--accent-color-soft)] px-3 py-2 font-semibold">
                                <Star
                                  className="size-5 shrink-0 text-[var(--accent-color)]"
                                  aria-hidden="true"
                                />
                                {rule.kind === "milestone"
                                  ? `Level ${rule.value}`
                                  : `Every ${rule.value} ${rule.value === 1 ? "level" : "levels"}`}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="secondary"
                                className={
                                  rule.active && data.enabled
                                    ? "gap-1.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
                                    : "gap-1.5 bg-muted text-muted-foreground"
                                }
                              >
                                <span
                                  className="size-1.5 rounded-full bg-current"
                                  aria-hidden="true"
                                />
                                {rule.active
                                  ? data.enabled
                                    ? "Active"
                                    : "Disabled"
                                  : "Paused"}
                              </Badge>
                            </TableCell>
                            <TableCell className="min-w-64 whitespace-normal">
                              <h4 className="break-words text-sm font-medium">
                                {rule.title}
                              </h4>
                              {rule.description && (
                                <p className="mt-1 break-words text-sm text-muted-foreground">
                                  {rule.description}
                                </p>
                              )}
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                                <span
                                  className={
                                    rule.active && data.enabled
                                      ? "font-medium text-emerald-700 dark:text-emerald-300"
                                      : undefined
                                  }
                                >
                                  {rule.kind === "interval"
                                    ? `Every ${rule.value} ${rule.value === 1 ? "level" : "levels"} gained`
                                    : `At level ${rule.value}`}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {rule.targets.length
                                    ? `Levels ${rule.targets.join(", ")}`
                                    : "No matching levels"}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="px-4">
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busy || loading}
                                onClick={() => onEdit(rule)}
                                aria-label={`Edit ${rule.title}`}
                              >
                                <Pencil aria-hidden="true" />
                                Edit
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <p className="font-medium">
                      Give members something to look forward to
                    </p>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Create a reward for every few levels or for a special
                      milestone.
                    </p>
                    <Button
                      variant="outline"
                      className="mt-4"
                      disabled={busy || loading || !data.levels.length}
                      onClick={onCreate}
                    >
                      Create your first reward
                    </Button>
                  </div>
                )}
              </div>
              <details className="rounded-xl border p-4">
                <summary className="cursor-pointer text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]">
                  Configured levels · {data.levels.length}
                </summary>
                <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
                  {data.levels.map(level => (
                    <li key={level.level}>
                      Level {level.level} · {level.title} ·{" "}
                      {level.xp_required.toLocaleString()} XP
                    </li>
                  ))}
                </ol>
              </details>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
