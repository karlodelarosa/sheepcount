"use client";

import { useEffect, useState } from "react";
import { Loader2, UserRoundPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";

type CreateAccountDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  people: SearchableSelectOption[];
  groups: SearchableSelectOption[];
  /** Why this person needs no group choice, or null when one is required. */
  placementFor: (personId: string) => string | null;
  /** Rejects with a user-facing message when the account was not created. */
  onCreate: (personId: string, groupId: string) => Promise<void>;
};

export function CreateAccountDialog({
  open,
  onOpenChange,
  people,
  groups,
  placementFor,
  onCreate,
}: CreateAccountDialogProps) {
  const [personId, setPersonId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [error, setError] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPersonId("");
    setGroupId("");
    setError("");
  }, [open]);

  const placement = personId ? placementFor(personId) : null;
  const needsGroup = Boolean(personId) && !placement;

  const handleCreate = async () => {
    setError("");
    setIsCreating(true);
    try {
      await onCreate(personId, groupId);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "The account could not be created.",
      );
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!isCreating) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserRoundPlus className="size-5" /> Create Circles account
          </DialogTitle>
          <DialogDescription>
            They get a Member ID and a temporary password. No email is needed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="circles-person">Person</Label>
            <SearchableSelect
              id="circles-person"
              options={people}
              value={personId}
              onValueChange={value => {
                setPersonId(value);
                setGroupId("");
                setError("");
              }}
              placeholder="Choose a person"
              searchPlaceholder="Search people"
              emptyMessage="No active people without an account"
              disabled={isCreating}
            />
            {placement && (
              <p className="text-sm text-muted-foreground">{placement}</p>
            )}
          </div>

          {needsGroup && (
            <div className="space-y-2">
              <Label htmlFor="circles-group">Cell group</Label>
              <SearchableSelect
                id="circles-group"
                options={groups}
                value={groupId}
                onValueChange={setGroupId}
                placeholder="Choose a cell group"
                searchPlaceholder="Search cell groups"
                emptyMessage="No active cell groups"
                disabled={isCreating}
              />
              <p className="text-sm text-muted-foreground">
                Circles accounts belong to a cell group. This person will be
                added as a member of the group you choose.
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isCreating}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="accent"
            disabled={!personId || (needsGroup && !groupId) || isCreating}
            onClick={() => void handleCreate()}
          >
            {isCreating && <Loader2 className="animate-spin" />}
            {isCreating ? "Creating…" : "Create account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
