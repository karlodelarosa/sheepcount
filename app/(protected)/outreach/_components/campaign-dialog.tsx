"use client";

import { useState } from "react";
import { Loader2, Target } from "lucide-react";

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
import type { OutreachCampaign } from "@/lib/supabase/outreach";
import { todayIso } from "../_lib/summary";
import type { OutreachActions } from "../_lib/use-outreach";
import { Optional } from "./contact-fields";

export function CampaignDialog({
  campaign,
  isSaving,
  onClose,
  onSave,
}: {
  campaign: OutreachCampaign | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: OutreachActions["saveCampaign"];
}) {
  const [name, setName] = useState(campaign?.name ?? "");
  const [location, setLocation] = useState(campaign?.location ?? "");
  const [target, setTarget] = useState(String(campaign?.targetCount ?? ""));
  const [startsOn, setStartsOn] = useState(campaign?.startsOn ?? todayIso());
  const [endsOn, setEndsOn] = useState(campaign?.endsOn ?? "");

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
            <Target className="size-5" />
            {campaign ? "Edit Campaign" : "New Campaign"}
          </DialogTitle>
          <DialogDescription>
            Set how many different people you want to reach.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={async event => {
            event.preventDefault();
            const saved = await onSave(
              { name, location, targetCount: Number(target), startsOn, endsOn },
              campaign?.id,
            );
            if (saved) onClose();
          }}
        >
          <div className="grid gap-2">
            <Label htmlFor="campaign-name">Name</Label>
            <Input
              id="campaign-name"
              value={name}
              maxLength={120}
              required
              disabled={isSaving}
              placeholder="Campus Ministry"
              className="rounded-xl"
              onChange={event => setName(event.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
            <div className="grid gap-2">
              <Label htmlFor="campaign-target">Target people</Label>
              <Input
                id="campaign-target"
                type="number"
                min={1}
                max={1000000}
                step={1}
                value={target}
                required
                disabled={isSaving}
                placeholder="200"
                className="rounded-xl"
                onChange={event => setTarget(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="campaign-location">
                Place <Optional />
              </Label>
              <Input
                id="campaign-location"
                value={location}
                maxLength={160}
                disabled={isSaving}
                placeholder="UP Diliman"
                className="rounded-xl"
                onChange={event => setLocation(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="campaign-start">Start date</Label>
              <Input
                id="campaign-start"
                type="date"
                value={startsOn}
                required
                disabled={isSaving}
                className="rounded-xl"
                onChange={event => setStartsOn(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="campaign-end">
                End date <Optional />
              </Label>
              <Input
                id="campaign-end"
                type="date"
                value={endsOn}
                min={startsOn}
                disabled={isSaving}
                className="rounded-xl"
                onChange={event => setEndsOn(event.target.value)}
              />
            </div>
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
              type="submit"
              variant="accent"
              className="rounded-xl"
              disabled={isSaving}
            >
              {isSaving ? <Loader2 className="animate-spin" /> : null}
              {campaign ? "Save Changes" : "Create Campaign"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
