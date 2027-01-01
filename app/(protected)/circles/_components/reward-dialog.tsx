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
import {
  rewardPayload,
  rewardTargets,
  type RewardInput,
  type RewardLevel,
  type RewardRule,
} from "@/lib/supabase/circles-rewards";

export function RewardDialog({
  levels,
  editing,
  onClose,
  onSave,
}: {
  levels: RewardLevel[];
  editing: RewardRule | null;
  onClose: () => void;
  onSave: (input: RewardInput) => Promise<void>;
}) {
  const [input, setInput] = useState<RewardInput>(
    editing ?? {
      title: "",
      description: "",
      kind: "interval",
      value: 1,
      active: true,
    },
  );
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const targets = rewardTargets(
    input,
    1,
    levels.map(level => level.level),
  );
  const update = <K extends keyof RewardInput>(key: K, value: RewardInput[K]) =>
    setInput(previous => ({ ...previous, [key]: value }));
  const next = () => {
    try {
      rewardPayload(input);
      if (!targets.length && input.active)
        throw new Error("Choose a target within the configured levels.");
      setError("");
      setStep(previous => previous + 1);
    } catch (cause) {
      setError((cause as Error).message);
    }
  };
  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editing
              ? "Edit organization reward"
              : "Create organization reward"}
          </DialogTitle>
          <DialogDescription>
            Step {step + 1} of 3 ·{" "}
            {
              [
                "Choose the reward",
                "Choose when it unlocks",
                "Review your reward",
              ][step]
            }
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={async event => {
            event.preventDefault();
            if (step < 2) {
              next();
              return;
            }
            setBusy(true);
            setError("");
            try {
              await onSave(rewardPayload(input));
              onClose();
            } catch (cause) {
              setError(
                (cause as { message?: string }).message ||
                  "Could not save the reward. Please try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="space-y-4">
            {step === 0 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="reward-title">What is the reward?</Label>
                  <Input
                    id="reward-title"
                    autoFocus
                    required
                    maxLength={80}
                    placeholder="A new book, a coffee break…"
                    value={input.title}
                    onChange={e => update("title", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reward-notes">Notes (optional)</Label>
                  <Textarea
                    id="reward-notes"
                    maxLength={300}
                    value={input.description}
                    onChange={e => update("description", e.target.value)}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  An organization reward is shared with every member. Members
                  choose their own private rewards in Circles.
                </p>
              </>
            )}
            {step === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="reward-trigger">When does it unlock?</Label>
                  <select
                    id="reward-trigger"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    value={input.kind}
                    onChange={e => {
                      update("kind", e.target.value as RewardInput["kind"]);
                      update(
                        "value",
                        e.target.value === "milestone"
                          ? (levels.find(level => level.level > 1)?.level ?? 2)
                          : 1,
                      );
                    }}
                  >
                    <option value="interval">Repeat every N levels</option>
                    <option value="milestone">At a specific milestone</option>
                  </select>
                </div>
                {input.kind === "interval" ? (
                  <div className="space-y-2">
                    <Label htmlFor="reward-interval">
                      Levels between rewards
                    </Label>
                    <Input
                      id="reward-interval"
                      type="number"
                      min={1}
                      max={Math.max(...levels.map(level => level.level)) - 1}
                      required
                      value={Number.isNaN(input.value) ? "" : input.value}
                      onChange={e => update("value", e.target.valueAsNumber)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Organization intervals start at level 1. Every 2 levels
                      unlocks at levels 3, 5, and so on.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Label htmlFor="reward-milestone">Milestone level</Label>
                    <select
                      id="reward-milestone"
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      value={input.value}
                      onChange={e => update("value", Number(e.target.value))}
                    >
                      {levels
                        .filter(level => level.level > 1)
                        .map(level => (
                          <option key={level.level} value={level.level}>
                            Level {level.level} · {level.title}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
                <p
                  className="rounded-lg bg-muted p-3 text-sm"
                  aria-live="polite"
                >
                  {targets.length
                    ? `Unlocks at ${targets.map(level => `level ${level}`).join(", ")}.`
                    : "No configured levels match this rule."}
                </p>
              </>
            )}
            {step === 2 && (
              <div className="space-y-3 rounded-lg border p-4">
                <h3 className="font-semibold">{input.title}</h3>
                {input.description && (
                  <p className="text-sm text-muted-foreground">
                    {input.description}
                  </p>
                )}
                <p className="text-sm">
                  {input.kind === "interval"
                    ? `Every ${input.value} ${input.value === 1 ? "level" : "levels"} gained`
                    : `When a member reaches level ${input.value}`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {targets.map(level => `Level ${level}`).join(" · ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  Applies to future progress. Rewards stack when a level matches
                  multiple rules. Previously earned rewards stay in each
                  member’s history.
                </p>
              </div>
            )}
            {editing && step === 2 && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={input.active}
                  onChange={e => update("active", e.target.checked)}
                />
                Active reward
              </label>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() =>
                step ? setStep(previous => previous - 1) : onClose()
              }
            >
              {step ? "Back" : "Cancel"}
            </Button>
            <Button type="submit" disabled={busy}>
              {busy
                ? "Saving…"
                : step === 2
                  ? editing
                    ? "Save changes"
                    : "Set reward"
                  : "Continue"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
