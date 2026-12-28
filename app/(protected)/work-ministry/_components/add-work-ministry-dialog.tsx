"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Users } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useGroupsMinistry } from "@/lib/groups-ministry";

interface AddWorkMinistryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddWorkMinistryDialog({
  open,
  onOpenChange,
}: AddWorkMinistryDialogProps) {
  const router = useRouter();
  const returnFocus = useRef<HTMLElement | null>(null);
  const { addWorkMinistry, workMinistries, isSaving } = useGroupsMinistry();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const resetForm = () => {
    setName("");
    setDescription("");
    setError("");
  };

  const handleSave = async () => {
    if (!name.trim() || isSaving) return;

    setError("");
    const ministry = await addWorkMinistry({
      name,
      description,
      sortOrder: workMinistries.length + 1,
    });

    if (ministry) {
      resetForm();
      onOpenChange(false);
      router.push(`/work-ministry/${ministry.id}`);
    } else
      setError(
        "Unable to create the ministry. Check the name is unique and try again.",
      );
  };

  const isFormValid = name.trim() !== "";

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!isSaving) onOpenChange(value);
      }}
    >
      <DialogContent
        onOpenAutoFocus={() => {
          returnFocus.current = document.activeElement as HTMLElement;
        }}
        onCloseAutoFocus={() => returnFocus.current?.focus()}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-[425px] border-slate-200/60 bg-white dark:bg-zinc-800 dark:border-zinc-700/60 dark:text-white"
      >
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]" />
            <div>
              <DialogTitle className="text-slate-900 dark:text-white">
                Add Work Ministry
              </DialogTitle>
              <DialogDescription className="text-slate-600 dark:text-zinc-400">
                Create a new ministry area. You can set up teams and roles on
                its detail page after creation.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={event => {
            event.preventDefault();
            void handleSave();
          }}
        >
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label
                htmlFor="ministry-name"
                className="text-slate-700 dark:text-zinc-300"
              >
                Ministry Name
              </Label>
              <Input
                id="ministry-name"
                required
                disabled={isSaving}
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Media Ministry"
                className="rounded-lg border-slate-200 dark:bg-zinc-700 dark:border-zinc-600 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="ministry-description"
                className="text-slate-700 dark:text-zinc-300"
              >
                Description (Optional)
              </Label>
              <Textarea
                id="ministry-description"
                disabled={isSaving}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Brief summary of this ministry's focus"
                className="rounded-lg border-slate-200 dark:bg-zinc-700 dark:border-zinc-600 dark:text-white"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="mb-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
              className="rounded-lg dark:border-zinc-600 dark:text-zinc-300"
            >
              Cancel
            </Button>
            <Button
              variant="accent"
              type="submit"
              disabled={!isFormValid || isSaving}
              className="rounded-lg bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Ministry
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
