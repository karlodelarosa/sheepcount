"use client";

import { useState } from "react";
import { Loader2, UserCheck } from "lucide-react";

import { PersonSelect } from "@/components/person-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import type { Person } from "@/lib/people";
import type { OutreachContact, OutreachMatch } from "@/lib/supabase/outreach";
import type { OutreachActions } from "../_lib/use-outreach";
import { MatchList } from "./match-list";

export function MoveToPeopleDialog({
  contact,
  people,
  isSaving,
  onClose,
  onMove,
}: {
  contact: OutreachContact;
  people: Person[];
  isSaving: boolean;
  onClose: () => void;
  onMove: OutreachActions["moveToPeople"];
}) {
  const [personId, setPersonId] = useState("");
  const [matches, setMatches] = useState<OutreachMatch[] | null>(null);
  const needsLastName = !contact.lastName && !personId;

  const move = async (resolution: {
    personId?: string | null;
    allowDuplicate?: boolean;
  }) => {
    const result = await onMove(contact.id, resolution);
    if (result?.status === "saved") onClose();
    else if (result?.status === "duplicate") setMatches(result.matches);
  };

  return (
    <Dialog
      open
      onOpenChange={open => {
        if (!open && !isSaving) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/60 dark:border-zinc-700/60 sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCheck className="size-5" />
            {matches ? "Already in People?" : "Move to People"}
          </DialogTitle>
          <DialogDescription>
            {matches
              ? `${contact.name} may already have a profile. Choose it to avoid a second one.`
              : `${contact.name} joins your directory as a Prospect. Their outreach history stays here.`}
          </DialogDescription>
        </DialogHeader>

        {matches ? (
          <MatchList
            matches={matches}
            disabled={isSaving}
            onSelect={match => void move({ personId: match.personId })}
          />
        ) : (
          <div className="grid min-w-0 gap-2">
            <Label htmlFor="outreach-link-person">Profile</Label>
            <PersonSelect
              id="outreach-link-person"
              people={people.filter(p => p.status !== "Deceased")}
              value={personId}
              onValueChange={setPersonId}
              pinnedOptions={[{ value: "", label: "Create a new profile" }]}
              triggerClassName="rounded-xl"
              disabled={isSaving}
            />
            {needsLastName ? (
              <p className="text-sm text-muted-foreground">
                Add a last name with Edit details before creating a profile.
              </p>
            ) : null}
          </div>
        )}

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
            disabled={isSaving || needsLastName}
            onClick={() =>
              void move(
                matches
                  ? { allowDuplicate: true }
                  : { personId: personId || null },
              )
            }
          >
            {isSaving ? <Loader2 className="animate-spin" /> : null}
            {matches
              ? "Different person, add new"
              : personId
                ? "Link Profile"
                : "Add to People"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
