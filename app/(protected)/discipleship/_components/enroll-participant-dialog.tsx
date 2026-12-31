"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PersonSelect } from "@/components/person-select";
import { Label } from "@/components/ui/label";
import { UserPlus } from "lucide-react";
import type { Person } from "@/lib/people";
import type {
  DiscipleshipEnrollment,
  DiscipleshipRole,
  DiscipleshipTrack,
  EnrollInTrackInput,
} from "@/lib/supabase/discipleship";

interface EnrollParticipantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackId: string | null;
  fixedPerson?: Person;
  tracks: DiscipleshipTrack[];
  people: Person[];
  enrollments: DiscipleshipEnrollment[];
  isSaving: boolean;
  onEnroll: (
    input: EnrollInTrackInput,
  ) => Promise<DiscipleshipEnrollment | null>;
}

export function EnrollParticipantDialog({
  open,
  onOpenChange,
  trackId: initialTrackId,
  fixedPerson,
  tracks,
  people,
  enrollments,
  isSaving,
  onEnroll,
}: EnrollParticipantDialogProps) {
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [role, setRole] = useState<DiscipleshipRole | "">("");
  const [mentorPersonId, setMentorPersonId] = useState("");

  const trackId = initialTrackId ?? selectedTrackId;
  const personId = fixedPerson?.id ?? selectedPersonId;
  const availableTracks = tracks.filter(
    t =>
      t.isActive &&
      t.status !== "finished" &&
      !enrollments.some(e => e.trackId === t.id && e.personId === personId),
  );
  const track = tracks.find(t => t.id === trackId);
  const canEnroll = Boolean(
    personId &&
      role &&
      trackId &&
      (!fixedPerson || availableTracks.some(t => t.id === trackId)) &&
      !(
        role === "Learner" &&
        track?.category === "Mentorship" &&
        !mentorPersonId
      ),
  );

  const availablePeople = useMemo(() => {
    const enrolledIds = enrollments
      .filter(e => e.trackId === trackId && e.status === "active")
      .map(e => e.personId);

    return people.filter(p => !enrolledIds.includes(p.id));
  }, [people, enrollments, trackId]);

  const mentorCandidates = useMemo(
    () => people.filter(p => p.id !== personId),
    [people, personId],
  );

  const resetForm = () => {
    setSelectedPersonId("");
    setSelectedTrackId("");
    setRole("");
    setMentorPersonId("");
  };

  const handleEnroll = async () => {
    if (!canEnroll || isSaving || !role) return;

    const enrollment = await onEnroll({
      trackId,
      personId,
      role,
      mentorPersonId:
        role === "Learner" && mentorPersonId ? mentorPersonId : undefined,
    });

    if (enrollment) {
      resetForm();
      onOpenChange(false);
    }
  };

  const DualModePrimaryButtonClass =
    "min-h-11 rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)] focus-visible:ring-[var(--accent-color)]";
  const DualModeInputClass =
    "rounded-lg bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white dark:placeholder:text-zinc-500";
  const DualModeLabelClass = "text-slate-700 dark:text-zinc-300";

  return (
    <Dialog
      open={open}
      onOpenChange={nextOpen => {
        if (isSaving) return;
        if (!nextOpen) resetForm();
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-[425px] dark:bg-zinc-800 dark:border-zinc-700">
        <DialogHeader>
          <DialogTitle className="text-slate-900 dark:text-white flex items-center gap-2">
            <UserPlus className="w-5 h-5" /> Enroll Participant
          </DialogTitle>
          <DialogDescription className="text-slate-600 dark:text-zinc-400">
            {fixedPerson
              ? `Enroll ${fixedPerson.name} in a discipleship program.`
              : `Assign a person to the ${track?.name ?? "selected"} program.`}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {fixedPerson ? (
            <div className="space-y-2">
              <p className={DualModeLabelClass}>Person</p>
              <p className="font-medium">{fixedPerson.name}</p>
              <Label htmlFor="program" className={DualModeLabelClass}>
                Program
              </Label>
              <Select
                value={selectedTrackId}
                onValueChange={setSelectedTrackId}
                disabled={isSaving || availableTracks.length === 0}
              >
                <SelectTrigger id="program" className={DualModeInputClass}>
                  <SelectValue placeholder="Choose a program" />
                </SelectTrigger>
                <SelectContent>
                  {availableTracks.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {availableTracks.length === 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  No available programs. This person may already be enrolled, or
                  all programs are finished or inactive.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="person" className={DualModeLabelClass}>
                Select Person
              </Label>
              <PersonSelect
                id="person"
                people={availablePeople}
                value={selectedPersonId}
                onValueChange={setSelectedPersonId}
                placeholder="Choose a person to enroll"
                triggerClassName={DualModeInputClass}
                emptyMessage="No available people"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="role" className={DualModeLabelClass}>
              Role in Program
            </Label>
            <Select
              disabled={isSaving}
              value={role}
              onValueChange={v => {
                setRole(v as DiscipleshipRole);
                setMentorPersonId("");
              }}
            >
              <SelectTrigger id="role" className={DualModeInputClass}>
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Learner">
                  Learner (Being Discipled)
                </SelectItem>
                <SelectItem value="Guide">Guide (Discipling Others)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {role === "Learner" && (
            <div className="space-y-2">
              <Label htmlFor="mentor" className={DualModeLabelClass}>
                Mentor {track?.category === "Mentorship" ? "*" : "(optional)"}
              </Label>
              <PersonSelect
                id="mentor"
                people={mentorCandidates}
                value={mentorPersonId}
                onValueChange={setMentorPersonId}
                placeholder="Select mentor"
                triggerClassName={DualModeInputClass}
                formatLabel={person => person.name}
              />
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            onClick={() => void handleEnroll()}
            disabled={!canEnroll || isSaving}
            className={DualModePrimaryButtonClass}
          >
            {isSaving ? "Enrolling…" : "Enroll in Program"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
