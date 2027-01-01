"use client";

import { useCallback, useEffect, useState } from "react";
import { ImageOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  rejectionReasons,
  type ChallengeSubmission,
  type ChallengeSubmissions,
} from "@/lib/supabase/circles-submissions";

const filters = [
  { value: "all", label: "All" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
] as const;
const statusLabel = {
  accepted: "Accepted",
  hidden: "Hidden by a moderator",
  rejected: "Rejected",
};
const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  });
const message = (cause: unknown) =>
  (cause as { message?: string })?.message || "Please try again.";

export function ChallengeSubmissionsDialog({
  challenge,
  onLoad,
  onReject,
  onRestore,
  onClose,
}: {
  challenge: { title: string; mission: string };
  onLoad: () => Promise<ChallengeSubmissions>;
  onReject: (postId: string, reason: string, note: string) => Promise<void>;
  onRestore: (rejectionId: string) => Promise<void>;
  onClose: () => void;
}) {
  const [data, setData] = useState<ChallengeSubmissions | null>(null);
  const [filter, setFilter] =
    useState<(typeof filters)[number]["value"]>("all");
  const [error, setError] = useState("");
  const [active, setActive] = useState<{
    id: string;
    action: "reject" | "restore";
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      setData(await onLoad());
      setError("");
    } catch (cause) {
      setError(message(cause));
    }
  }, [onLoad]);
  useEffect(() => {
    void load();
  }, [load]);

  const submissions = data?.submissions ?? [];
  const matches = (entry: ChallengeSubmission, value: string) =>
    value === "all" || (entry.status === "rejected") === (value === "rejected");
  const visible = submissions.filter(entry => matches(entry, filter));

  return (
    <Dialog open onOpenChange={open => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Submissions: {challenge.title}</DialogTitle>
          <DialogDescription>{challenge.mission}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2" aria-label="Submission status">
          {filters.map(({ value, label }) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? "default" : "outline"}
              aria-pressed={filter === value}
              disabled={busy}
              onClick={() => setFilter(value)}
            >
              {label}
              {data &&
                ` (${submissions.filter(entry => matches(entry, value)).length})`}
            </Button>
          ))}
        </div>
        {error && (
          <div role="alert" className="space-y-2 text-sm text-destructive">
            <p>Could not load submissions. {error}</p>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        )}
        {!data && !error && (
          <p role="status" className="py-8 text-center text-sm">
            Loading submissions…
          </p>
        )}
        {data && data.total > submissions.length && (
          <p className="text-xs text-muted-foreground">
            Showing the latest {submissions.length} of {data.total} submissions.
          </p>
        )}
        {data && !visible.length && (
          <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            {submissions.length
              ? "No submissions match this view."
              : "Nobody has submitted this challenge yet."}
          </p>
        )}
        <ul aria-label="Submissions" className="divide-y">
          {visible.map(entry => {
            const open = active?.id === entry.id ? active.action : null;
            const act = async (run: () => Promise<void>) => {
              setBusy(true);
              try {
                await run();
                setActive(null);
                await load();
              } finally {
                setBusy(false);
              }
            };
            return (
              <li key={entry.id} className="space-y-3 py-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold">
                      {entry.member_name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {entry.circle_name ? `${entry.circle_name} · ` : ""}
                      {formatDate(entry.submitted_at)} · Manila
                      {entry.late ? " · Late" : ""}
                    </p>
                  </div>
                  <Badge
                    variant={
                      entry.status === "rejected" ? "destructive" : "secondary"
                    }
                  >
                    {statusLabel[entry.status]}
                  </Badge>
                </div>
                {entry.feed_post_id ? (
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {entry.body}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    The member deleted this post.
                  </p>
                )}
                {entry.photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {entry.photos.map(photo =>
                      photo.url ? (
                        <a
                          key={photo.path}
                          href={photo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                          <img
                            src={photo.url}
                            alt={photo.alt_text}
                            loading="lazy"
                            className="aspect-square w-full rounded-lg bg-muted object-contain"
                          />
                        </a>
                      ) : (
                        <div
                          key={photo.path}
                          className="flex aspect-square flex-col items-center justify-center gap-2 rounded-lg bg-muted p-3 text-center text-xs text-muted-foreground"
                        >
                          <ImageOff className="size-5" aria-hidden="true" />
                          Photo unavailable
                        </div>
                      ),
                    )}
                  </div>
                )}
                {entry.status === "rejected" && (
                  <div className="rounded-lg bg-muted p-3 text-sm">
                    <p className="font-medium">{entry.reason}</p>
                    {entry.note && <p className="break-words">{entry.note}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">
                      Rejected by {entry.rejected_by_name || "an administrator"}
                      {entry.rejected_at &&
                        ` · ${formatDate(entry.rejected_at)}`}
                      {entry.points_removed > 0 &&
                        ` · ${entry.points_removed.toLocaleString()} points taken back`}
                    </p>
                  </div>
                )}
                {open === "reject" && entry.feed_post_id ? (
                  <RejectForm
                    id={entry.id}
                    name={entry.member_name}
                    busy={busy}
                    onCancel={() => setActive(null)}
                    onSubmit={(reason, note) =>
                      act(() => onReject(entry.feed_post_id!, reason, note))
                    }
                  />
                ) : open === "restore" ? (
                  <RestoreForm
                    busy={busy}
                    onCancel={() => setActive(null)}
                    onSubmit={() => act(() => onRestore(entry.id))}
                  />
                ) : entry.status !== "rejected" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    aria-label={`Reject submission from ${entry.member_name}`}
                    onClick={() =>
                      setActive({ id: entry.id, action: "reject" })
                    }
                  >
                    Reject
                  </Button>
                ) : (
                  entry.can_restore && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      aria-label={`Undo rejection for ${entry.member_name}`}
                      onClick={() =>
                        setActive({ id: entry.id, action: "restore" })
                      }
                    >
                      Undo rejection
                    </Button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function RejectForm({
  id,
  name,
  busy,
  onCancel,
  onSubmit,
}: {
  id: string;
  name: string;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (reason: string, note: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const needsNote = reason === "Other";
  return (
    <form
      className="space-y-3 rounded-lg border p-4"
      aria-label={`Reject submission from ${name}`}
      onSubmit={async event => {
        event.preventDefault();
        if (needsNote && !note.trim()) {
          setError("Explain what needs to change.");
          return;
        }
        setError("");
        try {
          await onSubmit(reason, note);
        } catch (cause) {
          setError(message(cause));
        }
      }}
    >
      <div className="space-y-2">
        <Label htmlFor={`reason-${id}`}>Reason</Label>
        <select
          id={`reason-${id}`}
          required
          autoFocus
          disabled={busy}
          value={reason}
          onChange={event => setReason(event.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Choose a reason</option>
          {rejectionReasons.map(value => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`note-${id}`}>
          Note to the member{needsNote ? "" : " (optional)"}
        </Label>
        <Textarea
          id={`note-${id}`}
          required={needsNote}
          maxLength={300}
          disabled={busy}
          value={note}
          onChange={event => setNote(event.target.value)}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        The post is hidden and its badge, XP and unspent points are taken back.
        The member sees your reason and can submit again.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="destructive" disabled={busy}>
          {busy ? "Rejecting…" : "Reject submission"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

function RestoreForm({
  busy,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  onCancel: () => void;
  onSubmit: () => Promise<void>;
}) {
  const [error, setError] = useState("");
  return (
    <div className="space-y-3 rounded-lg border p-4">
      <p className="text-sm">
        Accept this submission after all? The post becomes visible again and its
        badge, XP and the points taken back return to the member.
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          autoFocus
          disabled={busy}
          onClick={async () => {
            setError("");
            try {
              await onSubmit();
            } catch (cause) {
              setError(message(cause));
            }
          }}
        >
          {busy ? "Restoring…" : "Restore submission"}
        </Button>
        <Button size="sm" variant="outline" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
