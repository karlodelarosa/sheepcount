"use client";

import { Loader2, Trash2 } from "lucide-react";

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
import type { OutreachContact } from "@/lib/supabase/outreach";
import type { OutreachActions } from "../_lib/use-outreach";

export function DeleteContactDialog({
  contact,
  isSaving,
  onClose,
  onDelete,
}: {
  contact: OutreachContact;
  isSaving: boolean;
  onClose: () => void;
  onDelete: OutreachActions["removeContact"];
}) {
  return (
    <AlertDialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <AlertDialogContent className="rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Trash2 className="size-5" />
            Delete Contact
          </AlertDialogTitle>
          <AlertDialogDescription>
            Permanently delete {contact.name} and every meeting recorded with
            them? This cannot be undone.
            {contact.personId ? " Their People profile is kept." : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl" disabled={isSaving}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isSaving}
            className="rounded-xl bg-red-600 hover:bg-red-700 focus:ring-red-600"
            onClick={async event => {
              event.preventDefault();
              if (await onDelete(contact.id)) onClose();
            }}
          >
            {isSaving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
            Delete Contact
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
