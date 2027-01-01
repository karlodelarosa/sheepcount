"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MembershipFactsFields } from "./membership-facts-fields";
import { Loader2, Sparkles } from "lucide-react";
import {
  getMembershipDisplayLabel,
  getMembershipFacts,
  type MembershipFacts,
} from "@/lib/membership-path";
import type { MembershipType } from "@/lib/people";
import { MemberSinceField } from "./member-since-field";

interface ChangeMembershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personName: string;
  currentMembershipType: MembershipType;
  has201File?: boolean;
  isWorkingInChurch?: boolean;
  memberSince: string;
  visitDate?: string;
  /** memberSince is passed only when this change makes them a member. */
  onConfirm: (
    facts: MembershipFacts,
    memberSince?: string,
  ) => void | Promise<void>;
  isSaving?: boolean;
}

export function ChangeMembershipDialog({
  open,
  onOpenChange,
  personName,
  currentMembershipType,
  has201File,
  isWorkingInChurch,
  memberSince,
  visitDate,
  onConfirm,
  isSaving = false,
}: ChangeMembershipDialogProps) {
  const currentFacts = getMembershipFacts({
    membershipType: currentMembershipType,
    has201File,
    isWorkingInChurch,
  });
  const [facts, setFacts] = useState(currentFacts);
  const [newMemberSince, setNewMemberSince] = useState("");

  useEffect(() => {
    if (open) {
      setFacts(
        getMembershipFacts({
          membershipType: currentMembershipType,
          has201File,
          isWorkingInChurch,
        }),
      );
      setNewMemberSince("");
    }
  }, [open, currentMembershipType, has201File, isWorkingInChurch]);

  const currentLabel = getMembershipDisplayLabel(
    currentMembershipType,
    visitDate,
  );
  const hasChange =
    facts.has201File !== currentFacts.has201File ||
    facts.isWorkingInChurch !== currentFacts.isWorkingInChurch;
  const askMemberSince =
    facts.has201File && !currentFacts.has201File && !memberSince;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[420px] rounded-2xl border-slate-200/60 dark:border-zinc-700/60">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            Update 201 file & church work
          </DialogTitle>
          <DialogDescription>
            Record the 201 file and church work for{" "}
            <strong>{personName}</strong>. Their classification follows these
            two fields.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="rounded-xl border border-slate-200/60 bg-slate-50 px-4 py-3 text-sm dark:border-zinc-700/60 dark:bg-zinc-800/50">
            <span className="text-muted-foreground">Current: </span>
            <span className="font-medium">{currentLabel}</span>
          </div>

          <MembershipFactsFields
            value={facts}
            onChange={setFacts}
            disabled={isSaving}
            idPrefix="change-membership"
          />

          {askMemberSince && (
            <MemberSinceField
              defaultValue={newMemberSince}
              onChange={setNewMemberSince}
              disabled={isSaving}
            />
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
            className="rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isSaving || !hasChange}
            onClick={() =>
              void onConfirm(facts, askMemberSince ? newMemberSince : undefined)
            }
            className="rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)] focus-visible:ring-[var(--accent-color)]"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving…
              </>
            ) : (
              "Save changes"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
