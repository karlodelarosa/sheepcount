"use client";
import { Gift, Pencil, Plus, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
      <Card>
        <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-2">
              <Gift className="size-5" aria-hidden="true" />
              Rewards
            </CardTitle>
            <CardDescription>
              Celebrate progress with organization rewards and private,
              self-chosen treats in Circles.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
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
        <CardContent className="space-y-6">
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
              <div className="divide-y rounded-lg border px-4">
                <div className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <label
                      htmlFor="circles-rewards-enabled"
                      className="text-sm font-medium"
                    >
                      Levels and rewards
                    </label>
                    <p
                      id="circles-rewards-help"
                      className="mt-1 text-xs text-muted-foreground"
                    >
                      Controls profile levels and milestones. The reward shop
                      has its own settings. Turning this off keeps everyone’s
                      earned rewards and progress.
                    </p>
                  </div>
                  <Switch
                    id="circles-rewards-enabled"
                    aria-describedby="circles-rewards-help"
                    checked={data.enabled}
                    disabled={busy || loading}
                    onCheckedChange={value =>
                      onToggle(value, data.personal_enabled)
                    }
                  />
                </div>
                <div className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <label
                      htmlFor="circles-personal-rewards"
                      className="text-sm font-medium"
                    >
                      Allow personal reward setup
                    </label>
                    <p
                      id="circles-personal-help"
                      className="mt-1 text-xs text-muted-foreground"
                    >
                      Members set their own treats in Circles. Their reward
                      names and history stay private.
                    </p>
                  </div>
                  <Switch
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
                <h3 className="font-medium">Organization rewards</h3>
                <p className="text-sm text-muted-foreground">
                  Rewards unlock for future progress. Every matching reward
                  counts when rules overlap.
                </p>
                {data.rules.length ? (
                  <ul
                    aria-label="Organization rewards"
                    className="divide-y rounded-lg border"
                  >
                    {data.rules.map(rule => (
                      <li
                        key={rule.id}
                        className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="break-words font-medium">
                              {rule.title}
                            </h4>
                            <Badge
                              variant={
                                rule.active && data.enabled
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {rule.active
                                ? data.enabled
                                  ? "Active"
                                  : "Disabled"
                                : "Paused"}
                            </Badge>
                          </div>
                          {rule.description && (
                            <p className="break-words text-sm text-muted-foreground">
                              {rule.description}
                            </p>
                          )}
                          <p className="text-sm">
                            {rule.kind === "interval"
                              ? `Every ${rule.value} ${rule.value === 1 ? "level" : "levels"} gained`
                              : `At level ${rule.value}`}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {rule.targets.length
                              ? `Levels ${rule.targets.join(", ")}`
                              : "No matching levels"}
                          </p>
                        </div>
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
                      </li>
                    ))}
                  </ul>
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
              <details className="rounded-lg border p-4">
                <summary className="cursor-pointer text-sm font-medium">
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
