"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  activityLabels,
  type PointRates,
  type ShopSettings as Settings,
} from "@/lib/supabase/circles-shop";

export function ShopSettings({
  settings,
  onSave,
}: {
  settings: Settings;
  onSave: (settings: Settings) => Promise<void>;
}) {
  const [input, setInput] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async event => {
        event.preventDefault();
        setBusy(true);
        setError("");
        try {
          await onSave(input);
        } catch (cause) {
          setError(
            (cause as { message?: string }).message ||
              "Could not save shop settings.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <h3 className="font-medium">Shop and point earning</h3>
        <p className="text-sm text-muted-foreground">
          Reward points are spendable. XP and levels are kept separately.
        </p>
      </div>
      <fieldset disabled={busy} className="space-y-4">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={input.enabled}
            onChange={e => setInput({ ...input, enabled: e.target.checked })}
          />
          Open the reward shop
        </label>
        <p className="text-xs text-muted-foreground">
          Opening the shop enables levels and starts future point earning. Past
          XP is not converted. Turning it off preserves balances and existing
          requests.
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={input.membership_required_earn}
            onChange={e =>
              setInput({ ...input, membership_required_earn: e.target.checked })
            }
          />
          Require active cell-group membership to earn points
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={input.membership_required_spend}
            onChange={e =>
              setInput({
                ...input,
                membership_required_spend: e.target.checked,
              })
            }
          />
          Require active cell-group membership to request rewards
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(activityLabels) as (keyof PointRates)[]).map(kind => (
            <div key={kind} className="space-y-2">
              <Label htmlFor={`shop-points-${kind}`}>
                {activityLabels[kind]}
              </Label>
              <Input
                id={`shop-points-${kind}`}
                type="number"
                min={0}
                max={10000}
                step={1}
                required
                value={Number.isNaN(input.rates[kind]) ? "" : input.rates[kind]}
                onChange={e =>
                  setInput({
                    ...input,
                    rates: { ...input.rates, [kind]: e.target.valueAsNumber },
                  })
                }
              />
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Points per eligible activity. Set 0 to award none. Existing limits
          apply: attendance and reflections twice a week, highlights on three
          days a week, two community posts a week, and each challenge once.
        </p>
      </fieldset>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save shop settings"}
      </Button>
    </form>
  );
}
