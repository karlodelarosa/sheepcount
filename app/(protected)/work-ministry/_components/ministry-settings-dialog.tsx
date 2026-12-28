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
import { useReturnFocus } from "../_lib/use-return-focus";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import type { WorkMinistry } from "@/lib/supabase/work-ministries";

// Mount only while open so each opening starts from the latest saved values.
export function MinistrySettingsDialog({
  ministry,
  onClose,
}: {
  ministry: WorkMinistry;
  onClose: () => void;
}) {
  const returnFocus = useReturnFocus();
  const { updateWorkMinistryById, isSaving } = useGroupsMinistry();
  const [name, setName] = useState(ministry.name);
  const [description, setDescription] = useState(ministry.description);
  const [error, setError] = useState("");

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || isSaving) return;
    setError("");
    if (await updateWorkMinistryById(ministry.id, { name, description }))
      onClose();
    else
      setError(
        "Unable to save ministry details. Check the name is unique and try again.",
      );
  }

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent
        onCloseAutoFocus={returnFocus}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Ministry Settings</DialogTitle>
          <DialogDescription>
            Update the ministry name and description. Manage teams and roles in
            their tabs.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-ministry-name">Ministry Name</Label>
            <Input
              id="edit-ministry-name"
              required
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={isSaving}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-ministry-description">
              Description (optional)
            </Label>
            <Textarea
              id="edit-ministry-description"
              value={description}
              onChange={event => setDescription(event.target.value)}
              disabled={isSaving}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
