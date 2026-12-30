"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Target } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import {
  createOrganizationChallenge,
  loadOrganizationChallenges,
  type ManagedChallengeSchedule,
} from "@/lib/supabase/circles-challenges";
import { CreateChallengeDialog } from "./create-challenge-dialog";

const formatDate = (value: string) =>
  new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
  }).format(new Date(value));

export function OrganizationChallenges({
  organizationId,
}: {
  organizationId: string;
}) {
  const client = useMemo(() => createClient(), []);
  const [schedule, setSchedule] = useState<ManagedChallengeSchedule | null>(
    null,
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSchedule(await loadOrganizationChallenges(client, organizationId));
      setError("");
    } catch (cause) {
      setError((cause as { message?: string })?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  }, [client, organizationId]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Target className="size-5" aria-hidden="true" />
            Organization challenges
          </CardTitle>
          <CardDescription>
            Weekly missions shared with everyone in your organization on
            Circles.
          </CardDescription>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => void load()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
          <Button
            size="sm"
            disabled={loading || Boolean(error)}
            onClick={() => setOpen(true)}
          >
            <Plus className="size-4" aria-hidden="true" />
            Create challenge
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load challenges. {error}
          </p>
        ) : loading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading challenges…
          </p>
        ) : (
          <>
            {!schedule?.enabled && (
              <p className="mb-4 text-sm text-muted-foreground">
                Challenges are currently disabled in Circles. Publishing a
                challenge will enable the schedule, including existing published
                missions.
              </p>
            )}
            {schedule?.challenges.length ? (
              <ul className="divide-y">
                {schedule.challenges.map(challenge => (
                  <li
                    key={challenge.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs text-muted-foreground">
                        Week {challenge.week} ·{" "}
                        {formatDate(challenge.starts_at)} –{" "}
                        {formatDate(
                          new Date(
                            Date.parse(challenge.ends_at) - 1,
                          ).toISOString(),
                        )}{" "}
                        · Manila
                      </p>
                      <h3 className="break-words font-medium">
                        {challenge.title}
                      </h3>
                      <p className="break-words text-sm text-muted-foreground">
                        {challenge.mission}
                      </p>
                    </div>
                    <Badge
                      variant={
                        challenge.published && schedule.enabled
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {!challenge.published
                        ? "Draft"
                        : schedule.enabled
                          ? "Published"
                          : "Schedule disabled"}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-6 text-sm text-muted-foreground">
                No organization challenges yet. Create a weekly mission to get
                started.
              </p>
            )}
          </>
        )}
      </CardContent>
      <CreateChallengeDialog
        open={open}
        onOpenChange={setOpen}
        onCreate={async input => {
          await createOrganizationChallenge(client, organizationId, input);
          toast.success("Challenge published for your organization");
          await load();
        }}
      />
    </Card>
  );
}
