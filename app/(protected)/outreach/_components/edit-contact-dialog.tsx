"use client";

import { useState } from "react";
import { Loader2, Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { OutreachContact } from "@/lib/supabase/outreach";
import type { OutreachActions } from "../_lib/use-outreach";
import { ContactFields } from "./contact-fields";

/** Mount with the contact's id as key so the form starts from its details. */
export function EditContactDialog({
  contact,
  isSaving,
  onClose,
  onSave,
}: {
  contact: OutreachContact;
  isSaving: boolean;
  onClose: () => void;
  onSave: OutreachActions["updateContact"];
}) {
  const [details, setDetails] = useState(contact);

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/60 dark:border-zinc-700/60 sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="size-5" />
            Edit Contact
          </DialogTitle>
          <DialogDescription>
            {contact.personId
              ? "Changes the outreach contact only, not the People profile."
              : "Update how you know and reach this person."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async event => {
            event.preventDefault();
            if (await onSave(contact.id, details)) onClose();
          }}
        >
          <ContactFields
            value={details}
            onChange={next => setDetails({ ...details, ...next })}
            disabled={isSaving}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="rounded-xl"
              disabled={isSaving}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              className="rounded-xl"
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="animate-spin" /> : null}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
