"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ChallengeInput } from "@/lib/supabase/circles-challenges";

const initial: ChallengeInput = {
  title: "",
  mission: "",
  details: "",
  icebreaker: "",
  startDate: "",
  requiresPhoto: false,
  badgeKey: "gratitude",
  badgeTitle: "",
};

export function CreateChallengeDialog({
  open,
  onOpenChange,
  onCreate,
  initialInput,
}: {
  initialInput?: ChallengeInput;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (input: ChallengeInput) => Promise<void>;
}) {
  const [input, setInput] = useState(initialInput ?? initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = <K extends keyof ChallengeInput>(
    key: K,
    value: ChallengeInput[K],
  ) => setInput(previous => ({ ...previous, [key]: value }));

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!busy) onOpenChange(value);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {initialInput
              ? "Edit organization challenge"
              : "Create organization challenge"}
          </DialogTitle>
          <DialogDescription>
            {initialInput
              ? "Update the mission, schedule, and achievement for your organization. Saving keeps this challenge’s current visibility."
              : "Publish a weekly mission for everyone in your organization on Circles. Creating a challenge also enables the organization’s challenge schedule."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async event => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await onCreate(input);
              setInput(initial);
              onOpenChange(false);
            } catch (cause) {
              setError(
                (cause as { message?: string })?.message ||
                  "Could not save the challenge. Please try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="challenge-title">Title</Label>
              <Input
                id="challenge-title"
                required
                maxLength={120}
                value={input.title}
                onChange={e => update("title", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="challenge-mission">Mission</Label>
              <Textarea
                id="challenge-mission"
                required
                maxLength={2000}
                value={input.mission}
                onChange={e => update("mission", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="challenge-details">
                Mission steps (one per line)
              </Label>
              <Textarea
                id="challenge-details"
                required
                maxLength={40019}
                value={input.details}
                onChange={e => update("details", e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Up to 20 steps, 2,000 characters each.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="challenge-icebreaker">
                Gathering discussion question
              </Label>
              <Textarea
                id="challenge-icebreaker"
                required
                maxLength={2000}
                value={input.icebreaker}
                onChange={e => update("icebreaker", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="challenge-start">
                Start date (Monday, Manila time)
              </Label>
              <Input
                id="challenge-start"
                type="date"
                required
                aria-describedby="challenge-date-help"
                value={input.startDate}
                onChange={e => update("startDate", e.target.value)}
              />
              <p
                id="challenge-date-help"
                className="text-xs text-muted-foreground"
              >
                Runs from Monday at midnight until the following Monday. Past
                missions stay available for catch-up.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="challenge-badge-title">Achievement title</Label>
                <Input
                  id="challenge-badge-title"
                  required
                  maxLength={120}
                  value={input.badgeTitle}
                  onChange={e => update("badgeTitle", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="challenge-badge">Achievement icon</Label>
                <select
                  id="challenge-badge"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  value={input.badgeKey}
                  onChange={e =>
                    update(
                      "badgeKey",
                      e.target.value as ChallengeInput["badgeKey"],
                    )
                  }
                >
                  <option value="hello">Welcome</option>
                  <option value="faith">Faith</option>
                  <option value="word">Bible</option>
                  <option value="leaders">Community</option>
                  <option value="gratitude">Gratitude</option>
                </select>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={input.requiresPhoto}
                onChange={e => update("requiresPhoto", e.target.checked)}
              />
              Require a photo with the submission
            </label>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {initialInput
                ? busy
                  ? "Saving…"
                  : "Save changes"
                : busy
                  ? "Publishing…"
                  : "Publish challenge"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
