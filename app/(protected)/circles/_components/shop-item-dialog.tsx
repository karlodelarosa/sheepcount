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
  itemPayload,
  type ItemInput,
  type ShopItem,
  type ShopTier,
} from "@/lib/supabase/circles-shop";

export function ShopItemDialog({
  editing,
  tiers,
  onClose,
  onSave,
}: {
  editing: ShopItem | null;
  tiers: ShopTier[];
  onClose: () => void;
  onSave: (input: ItemInput) => Promise<void>;
}) {
  const [input, setInput] = useState<ItemInput>(
    editing ?? {
      title: "",
      description: "",
      image_url: "",
      tier_id: tiers[0]?.id ?? "",
      price: 100,
      stock: 0,
      active: false,
    },
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = <K extends keyof ItemInput>(key: K, value: ItemInput[K]) =>
    setInput(previous => ({ ...previous, [key]: value }));
  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit shop reward" : "Add shop reward"}
          </DialogTitle>
          <DialogDescription>
            Set its point price, tier, and available stock. Existing requests
            keep the price and item details they reserved.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async event => {
            event.preventDefault();
            setBusy(true);
            setError("");
            try {
              await onSave(itemPayload(input));
              onClose();
            } catch (cause) {
              setError(
                (cause as { message?: string }).message ||
                  "Could not save the item.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset disabled={busy} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="shop-item-title">Reward name</Label>
              <Input
                id="shop-item-title"
                required
                maxLength={100}
                placeholder="Coffee drink, journal…"
                value={input.title}
                onChange={e => change("title", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shop-item-description">
                Description and pickup instructions
              </Label>
              <Textarea
                id="shop-item-description"
                maxLength={1000}
                value={input.description}
                onChange={e => change("description", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shop-item-image">Image URL (optional)</Label>
              <Input
                id="shop-item-image"
                type="url"
                maxLength={2000}
                placeholder="https://…"
                value={input.image_url}
                onChange={e => change("image_url", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shop-item-tier">Reward tier</Label>
              <select
                id="shop-item-tier"
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                required
                value={input.tier_id}
                onChange={e => change("tier_id", e.target.value)}
              >
                {tiers.map(tier => (
                  <option key={tier.id} value={tier.id}>
                    {tier.name} · Level {tier.minimum_level}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="shop-item-price">Point price</Label>
                <Input
                  id="shop-item-price"
                  type="number"
                  min={1}
                  max={1000000}
                  step={1}
                  required
                  value={Number.isNaN(input.price) ? "" : input.price}
                  onChange={e => change("price", e.target.valueAsNumber)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shop-item-stock">Available stock</Label>
                <Input
                  id="shop-item-stock"
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  required
                  value={Number.isNaN(input.stock) ? "" : input.stock}
                  onChange={e => change("stock", e.target.valueAsNumber)}
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={input.active}
                onChange={e => change("active", e.target.checked)}
              />
              Visible in the reward shop
            </label>
            <p className="text-xs text-muted-foreground">
              Stock is the quantity available for new requests. Items already
              reserved are tracked separately.
            </p>
          </fieldset>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving…" : "Save reward"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
