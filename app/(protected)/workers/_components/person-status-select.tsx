"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChangeMembershipDialog } from "@/app/(protected)/people/_components/change-membership-dialog";
import {
  getMembershipDisplayColor,
  getMembershipDisplayLabel,
  getPersonVisitDate,
} from "@/lib/membership-path";
import { usePeople, type Person } from "@/lib/people";
import { cn } from "@/lib/utils";

export function PersonStatusSelect({ person }: { person: Person }) {
  const { updatePerson, isSaving } = usePeople();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        disabled={isSaving}
        aria-label={`Update 201 file and church work for ${person.name}`}
        className={cn(
          "rounded-lg text-xs",
          getMembershipDisplayColor(
            person.membershipType,
            getPersonVisitDate(person),
          ),
        )}
      >
        {getMembershipDisplayLabel(
          person.membershipType,
          getPersonVisitDate(person),
        )}
      </Button>
      <ChangeMembershipDialog
        open={open}
        onOpenChange={setOpen}
        personName={person.name}
        currentMembershipType={person.membershipType}
        has201File={person.has201File}
        isWorkingInChurch={person.isWorkingInChurch}
        memberSince={person.memberSince}
        isSaving={isSaving}
        onConfirm={async (facts, memberSince) => {
          const updated = await updatePerson(person.id, {
            ...facts,
            ...(memberSince !== undefined ? { memberSince } : {}),
          });
          if (updated) setOpen(false);
        }}
      />
    </>
  );
}
