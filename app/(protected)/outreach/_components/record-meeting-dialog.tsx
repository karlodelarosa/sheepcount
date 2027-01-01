"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, UserPlus } from "lucide-react";

import { PersonSelect } from "@/components/person-select";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Person } from "@/lib/people";
import type {
  OutreachCampaign,
  OutreachContact,
  OutreachMatch,
  OutreachResolution,
} from "@/lib/supabase/outreach";
import { todayIso } from "../_lib/summary";
import type { OutreachActions } from "../_lib/use-outreach";
import { ContactFields, EMPTY_CONTACT, Optional } from "./contact-fields";
import { MatchList } from "./match-list";

type RecordMeetingDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set when logging another meeting with someone already recorded. */
  contact: OutreachContact | null;
  defaultCampaignId: string | null;
  campaigns: OutreachCampaign[];
  people: Person[];
  isSaving: boolean;
  onRecord: OutreachActions["record"];
};

const NO_CAMPAIGN = "none";

export function RecordMeetingDialog({
  open,
  onOpenChange,
  contact,
  defaultCampaignId,
  campaigns,
  people,
  isSaving,
  onRecord,
}: RecordMeetingDialogProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [details, setDetails] = useState(EMPTY_CONTACT);
  const [campaignId, setCampaignId] = useState(NO_CAMPAIGN);
  const [metBy, setMetBy] = useState("");
  const [metOn, setMetOn] = useState(todayIso);
  const [notes, setNotes] = useState("");
  const [addedCount, setAddedCount] = useState(0);
  const [pending, setPending] = useState<{
    matches: OutreachMatch[];
    addAnother: boolean;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setDetails(EMPTY_CONTACT);
    setCampaignId(defaultCampaignId ?? NO_CAMPAIGN);
    setMetBy("");
    setMetOn(todayIso());
    setNotes("");
    setAddedCount(0);
    setPending(null);
  }, [open, defaultCampaignId]);

  const submit = async (
    addAnother: boolean,
    resolution?: OutreachResolution,
  ) => {
    const result = await onRecord({
      contact: contact ? undefined : details,
      encounter: {
        campaignId: campaignId === NO_CAMPAIGN ? null : campaignId,
        metByPersonId: metBy || null,
        metOn,
        notes,
      },
      resolution: contact ? { contactId: contact.id } : resolution,
    });
    if (!result) return;
    if (result.status === "duplicate") {
      setPending({ matches: result.matches, addAnother });
      return;
    }
    setPending(null);
    if (!addAnother) {
      onOpenChange(false);
      return;
    }
    // The place, campaign, date, and worker stay for the next name.
    setDetails({ ...EMPTY_CONTACT, place: details.place });
    setNotes("");
    setAddedCount(count => count + 1);
    window.setTimeout(
      () => document.getElementById("outreach-firstName")?.focus(),
      50,
    );
  };

  const validateAndSubmit = (addAnother: boolean) => {
    if (formRef.current?.reportValidity()) void submit(addAnother);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={next => {
        if (!isSaving) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-slate-200/60 dark:border-zinc-700/60 sm:max-w-[560px]">
        {pending ? (
          <>
            <DialogHeader>
              <DialogTitle>Is this the same person?</DialogTitle>
              <DialogDescription>
                {`${details.firstName} ${details.lastName}`.trim()} may already
                be recorded. Choose the same person to add this meeting to their
                history, so they are counted once.
              </DialogDescription>
            </DialogHeader>
            <MatchList
              matches={pending.matches}
              disabled={isSaving}
              onSelect={match =>
                void submit(pending.addAnother, {
                  contactId: match.contactId,
                  personId: match.contactId ? null : match.personId,
                })
              }
            />
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl"
                disabled={isSaving}
                onClick={() => setPending(null)}
              >
                Back
              </Button>
              <Button
                type="button"
                variant="accent"
                className="rounded-xl"
                disabled={isSaving}
                onClick={() =>
                  void submit(pending.addAnother, { allowDuplicate: true })
                }
              >
                {isSaving ? <Loader2 className="animate-spin" /> : null}
                Different person, add new
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="size-5" />
                {contact
                  ? `Log meeting with ${contact.name}`
                  : "Record Contact"}
                {addedCount > 0 ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    · {addedCount} added
                  </span>
                ) : null}
              </DialogTitle>
              <DialogDescription>
                {contact ? (
                  "Adds to their history. They still count as one person reached."
                ) : (
                  <>
                    Enter someone you met. Use <strong>Save &amp; next</strong>{" "}
                    to keep entering names quickly.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>

            <form
              ref={formRef}
              className="space-y-4"
              onSubmit={event => {
                event.preventDefault();
                validateAndSubmit(false);
              }}
            >
              {contact ? null : (
                <ContactFields
                  value={details}
                  onChange={setDetails}
                  disabled={isSaving}
                />
              )}

              <div className="grid gap-4 rounded-xl border border-slate-200/60 p-3 dark:border-zinc-700/60">
                <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
                  <div className="grid min-w-0 gap-2">
                    <Label htmlFor="outreach-campaign">Campaign</Label>
                    <Select
                      value={campaignId}
                      onValueChange={setCampaignId}
                      disabled={isSaving}
                    >
                      <SelectTrigger
                        id="outreach-campaign"
                        className="w-full rounded-xl"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NO_CAMPAIGN}>No campaign</SelectItem>
                        {campaigns.map(campaign => (
                          <SelectItem key={campaign.id} value={campaign.id}>
                            {campaign.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="outreach-metOn">Date met</Label>
                    <Input
                      id="outreach-metOn"
                      type="date"
                      value={metOn}
                      max={todayIso()}
                      required
                      disabled={isSaving}
                      className="rounded-xl"
                      onChange={event => setMetOn(event.target.value)}
                    />
                  </div>
                </div>
                <div className="grid min-w-0 gap-2">
                  <Label htmlFor="outreach-metBy">
                    Met by <Optional />
                  </Label>
                  <PersonSelect
                    id="outreach-metBy"
                    people={people.filter(p => p.status === "Active")}
                    value={metBy}
                    onValueChange={setMetBy}
                    pinnedOptions={[{ value: "", label: "Not specified" }]}
                    triggerClassName="rounded-xl"
                    disabled={isSaving}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="outreach-notes">
                    Notes <Optional />
                  </Label>
                  <Textarea
                    id="outreach-notes"
                    value={notes}
                    maxLength={2000}
                    rows={2}
                    placeholder="Open to Bible study, prayer request..."
                    disabled={isSaving}
                    className="rounded-xl"
                    onChange={event => setNotes(event.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-xl"
                  disabled={isSaving}
                  onClick={() => onOpenChange(false)}
                >
                  {addedCount > 0 ? "Done" : "Cancel"}
                </Button>
                {contact ? null : (
                  <Button
                    type="button"
                    variant="secondary"
                    className="rounded-xl"
                    disabled={isSaving}
                    onClick={() => validateAndSubmit(true)}
                  >
                    Save &amp; next
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="accent"
                  className="rounded-xl"
                  disabled={isSaving}
                >
                  {isSaving ? <Loader2 className="animate-spin" /> : null}
                  {contact ? "Save meeting" : "Save & close"}
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
