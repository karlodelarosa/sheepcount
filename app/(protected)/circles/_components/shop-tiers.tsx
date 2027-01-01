"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tierPayload, type ShopTier } from "@/lib/supabase/circles-shop";

export function ShopTiers({
  tiers,
  levels,
  onSave,
}: {
  tiers: ShopTier[];
  levels: number[];
  onSave: (
    tier: Pick<ShopTier, "name" | "minimum_level">,
    id: string | null,
  ) => Promise<void>;
}) {
  const [editing, setEditing] = useState<{
    id: string | null;
    name: string;
    minimum_level: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-medium">Reward tiers</h3>
          <p className="text-sm text-muted-foreground">
            A member’s level unlocks a tier. Points pay for an item.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={busy || !levels.length}
          onClick={() => {
            setEditing({ id: null, name: "", minimum_level: levels[0] });
            setError("");
          }}
        >
          Add tier
        </Button>
      </div>
      <ul className="divide-y rounded-lg border" aria-label="Reward tiers">
        {tiers.map(tier => (
          <li
            key={tier.id}
            className="flex items-center justify-between gap-3 p-3"
          >
            <span className="text-sm">
              {tier.name} · Level {tier.minimum_level}
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Edit tier ${tier.name}`}
              disabled={busy}
              onClick={() => {
                setEditing(tier);
                setError("");
              }}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>
      {editing && (
        <form
          className="space-y-3 rounded-lg border p-4"
          onSubmit={async event => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await onSave(tierPayload(editing), editing.id);
              setEditing(null);
            } catch (cause) {
              setError(
                (cause as { message?: string }).message ||
                  "Could not save the tier.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="shop-tier-name">Tier name</Label>
              <Input
                id="shop-tier-name"
                required
                maxLength={60}
                value={editing.name}
                onChange={e => setEditing({ ...editing, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shop-tier-level">Unlock level</Label>
              <select
                id="shop-tier-level"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                value={editing.minimum_level}
                onChange={e =>
                  setEditing({
                    ...editing,
                    minimum_level: Number(e.target.value),
                  })
                }
              >
                {levels.map(level => (
                  <option key={level} value={level}>
                    Level {level}
                  </option>
                ))}
              </select>
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save tier"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
