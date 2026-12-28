"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import type { WorkMinistry } from "@/lib/supabase/work-ministries";
import { cn } from "@/lib/utils";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";

export function DeleteMinistryButton({
  ministry,
  onDelete,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "onClick" | "children"> & {
  ministry: WorkMinistry;
  /** Replaces the default delete, e.g. to leave the page afterwards. */
  onDelete?: () => Promise<boolean>;
}) {
  const { removeWorkMinistryById, isSaving } = useGroupsMinistry();
  const [open, setOpen] = useState(false);

  async function confirm() {
    const deleted = await (onDelete?.() ?? removeWorkMinistryById(ministry.id));
    if (deleted) setOpen(false);
  }

  return (
    <>
      <Button
        variant="outline"
        {...props}
        disabled={props.disabled || isSaving}
        aria-label={`Delete ${ministry.name}`}
        onClick={() => setOpen(true)}
        className={cn(
          "text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-900/50 dark:hover:text-red-300",
          className,
        )}
      >
        <Trash2 className="size-4" />
        Delete
      </Button>
      <ConfirmDeleteDialog
        open={open}
        onOpenChange={next => {
          if (!isSaving) setOpen(next);
        }}
        title="Delete Ministry"
        description={`Delete "${ministry.name}"? This cannot be undone.`}
        confirmLabel="Delete Ministry"
        onConfirm={confirm}
        isLoading={isSaving}
      />
    </>
  );
}
