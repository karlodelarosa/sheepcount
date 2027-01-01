"use client";

import { useMemo, useState } from "react";
import { Loader2, Merge } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import type { OutreachContact } from "@/lib/supabase/outreach";
import type { OutreachActions } from "../_lib/use-outreach";

export function MergeContactDialog({
  contact,
  contacts,
  isSaving,
  onClose,
  onMerge,
}: {
  contact: OutreachContact;
  contacts: OutreachContact[];
  isSaving: boolean;
  onClose: () => void;
  onMerge: OutreachActions["mergeContacts"];
}) {
  const [duplicateId, setDuplicateId] = useState("");
  const options = useMemo(
    () =>
      contacts
        // Two contacts with different People profiles are different people.
        .filter(
          other =>
            other.id !== contact.id && !(other.personId && contact.personId),
        )
        .map(other => ({
          value: other.id,
          label: [other.name, other.phone || other.place]
            .filter(Boolean)
            .join(" - "),
          keywords: `${other.email} ${other.socialContact} ${other.place}`,
        })),
    [contact, contacts],
  );

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent className="rounded-2xl border-slate-200/60 dark:border-zinc-700/60 sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="size-5" />
            Merge Duplicate
          </DialogTitle>
          <DialogDescription>
            Keep {contact.name} and choose the duplicate to remove. Its meetings
            and missing details move to {contact.name}. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="grid min-w-0 gap-2">
          <Label htmlFor="outreach-duplicate">Duplicate contact</Label>
          <SearchableSelect
            id="outreach-duplicate"
            options={options}
            value={duplicateId}
            onValueChange={setDuplicateId}
            placeholder="Choose a contact"
            searchPlaceholder="Search contacts..."
            emptyMessage="No contacts found"
            triggerClassName="rounded-xl"
            disabled={isSaving}
          />
        </div>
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
            type="button"
            variant="accent"
            className="rounded-xl"
            disabled={isSaving || !duplicateId}
            onClick={async () => {
              if (await onMerge(contact.id, duplicateId)) onClose();
            }}
          >
            {isSaving ? <Loader2 className="animate-spin" /> : null}
            Merge Contacts
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
