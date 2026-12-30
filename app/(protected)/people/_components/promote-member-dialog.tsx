"use client";

import { useEffect, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UserCheck } from "lucide-react";
import { MemberSinceField } from "./member-since-field";

interface PromoteMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  personName: string;
  nextStepLabel: string;
  /** True when this step makes them a member and no date is recorded. */
  askMemberSince: boolean;
  onConfirm: (memberSince?: string) => void;
}

export function PromoteMemberDialog({
  open,
  onOpenChange,
  personName,
  nextStepLabel,
  askMemberSince,
  onConfirm,
}: PromoteMemberDialogProps) {
  const [memberSince, setMemberSince] = useState("");

  useEffect(() => {
    if (open) setMemberSince("");
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <UserCheck className="w-5 h-5" />
            Promote to {nextStepLabel}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Move <strong>{personName}</strong> to{" "}
            <strong>{nextStepLabel}</strong> on their journey? This updates
            their membership type in your directory.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {askMemberSince && <MemberSinceField onChange={setMemberSince} />}
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onConfirm(askMemberSince ? memberSince : undefined)}
            className="rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)] focus-visible:ring-[var(--accent-color)]"
          >
            Promote to {nextStepLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
