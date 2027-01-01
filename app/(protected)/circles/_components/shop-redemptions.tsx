"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Redemption, RedemptionStatus } from "@/lib/supabase/circles-shop";

const statusLabel: Record<RedemptionStatus, string> = {
  requested: "Requested",
  ready: "Ready for pickup",
  redeemed: "Redeemed",
  cancelled: "Cancelled",
};
export function ShopRedemptions({
  requests,
  loading,
  query,
  onSearch,
  onUpdate,
}: {
  requests: Redemption[];
  loading: boolean;
  query: string;
  onSearch: (query: string) => void;
  onUpdate: (
    id: string,
    status: RedemptionStatus,
    confirmed: boolean,
    note: string,
  ) => Promise<void>;
}) {
  const [filter, setFilter] = useState("open");
  const [search, setSearch] = useState(query);
  const [action, setAction] = useState<{
    request: Redemption;
    status: RedemptionStatus;
  } | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const visible = requests.filter(
    request =>
      filter === "all" ||
      (filter === "open"
        ? ["requested", "ready"].includes(request.status)
        : request.status === filter),
  );
  const select = (request: Redemption, status: RedemptionStatus) => {
    setAction({ request, status });
    setConfirmed(false);
    setNote("");
    setError("");
  };
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium">Redemption requests</h3>
        <p className="text-sm text-muted-foreground">
          Mark Redeemed only after the member has received the item. Handovers
          record the administrator and time.
        </p>
      </div>
      <form
        className="flex flex-wrap gap-2"
        onSubmit={event => {
          event.preventDefault();
          onSearch(search);
        }}
      >
        <Input
          aria-label="Search redemption requests"
          className="w-full sm:max-w-sm"
          placeholder="Pickup code, reward, or member"
          maxLength={100}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <Button variant="outline" type="submit" disabled={loading}>
          Search
        </Button>
        <select
          aria-label="Redemption status"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="open">Open requests</option>
          <option value="all">All statuses</option>
          {Object.entries(statusLabel).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </form>
      <p className="text-xs text-muted-foreground">
        Up to 200 matching requests, with open requests first. Search a pickup
        code to find older requests.
      </p>
      {visible.length ? (
        <ul
          className="divide-y rounded-lg border"
          aria-label="Redemption requests"
        >
          {visible.map(request => (
            <li
              key={request.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <h4 className="break-words font-medium">
                  {request.title} · {request.member_name}
                </h4>
                <p className="text-sm">
                  {statusLabel[request.status]} ·{" "}
                  {request.price.toLocaleString()} points
                </p>
                <p className="font-mono text-sm">{request.code}</p>
                <p className="text-xs text-muted-foreground">
                  Requested{" "}
                  {new Date(request.requested_at).toLocaleString("en-PH", {
                    timeZone: "Asia/Manila",
                  })}{" "}
                  · Manila
                </p>
                {request.redeemed_at && (
                  <p className="text-xs text-muted-foreground">
                    Handed over by{" "}
                    {request.redeemed_by_name || "an administrator"} ·{" "}
                    {new Date(request.redeemed_at).toLocaleString("en-PH", {
                      timeZone: "Asia/Manila",
                    })}
                  </p>
                )}
                {request.cancellation_note && (
                  <p className="text-xs text-muted-foreground">
                    {request.cancellation_note}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {request.status === "requested" && (
                  <Button
                    size="sm"
                    disabled={loading}
                    onClick={() => select(request, "ready")}
                  >
                    Mark ready
                  </Button>
                )}
                {request.status === "ready" && (
                  <Button
                    size="sm"
                    disabled={loading}
                    onClick={() => select(request, "redeemed")}
                  >
                    Confirm handover
                  </Button>
                )}
                {["requested", "ready"].includes(request.status) && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={loading}
                    onClick={() => select(request, "cancelled")}
                  >
                    Cancel request
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
          No redemption requests match this view.
        </p>
      )}
      {action && (
        <Dialog
          open
          onOpenChange={open => {
            if (!open && !busy) setAction(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {action.status === "redeemed"
                  ? "Confirm the item was handed over"
                  : action.status === "ready"
                    ? "Mark this reward ready for pickup?"
                    : "Cancel and refund this request?"}
              </DialogTitle>
              <DialogDescription>
                {action.request.title} for {action.request.member_name} ·{" "}
                {action.request.code}.{" "}
                {action.status === "cancelled"
                  ? "Their points and the reserved item will be returned once."
                  : action.status === "redeemed"
                    ? "This confirms an actual handover and cannot be undone."
                    : "The member will see Ready for pickup in Circles."}
              </DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={async event => {
                event.preventDefault();
                setBusy(true);
                setError("");
                try {
                  await onUpdate(
                    action.request.id,
                    action.status,
                    confirmed,
                    note,
                  );
                  setAction(null);
                } catch (cause) {
                  setError(
                    (cause as { message?: string }).message ||
                      "Could not update this request.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
            >
              {action.status === "redeemed" && (
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    required
                    checked={confirmed}
                    disabled={busy}
                    onChange={e => setConfirmed(e.target.checked)}
                  />
                  I have handed this item to the member.
                </label>
              )}
              {action.status === "cancelled" && (
                <div className="space-y-2">
                  <Label htmlFor="shop-cancel-reason">
                    Cancellation reason
                  </Label>
                  <Input
                    id="shop-cancel-reason"
                    required
                    maxLength={300}
                    disabled={busy}
                    value={note}
                    onChange={e => setNote(e.target.value)}
                  />
                </div>
              )}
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
                  onClick={() => setAction(null)}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  disabled={
                    busy || (action.status === "redeemed" && !confirmed)
                  }
                >
                  {busy
                    ? "Saving…"
                    : action.status === "redeemed"
                      ? "Mark Redeemed"
                      : action.status === "cancelled"
                        ? "Cancel and refund"
                        : "Mark ready"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
