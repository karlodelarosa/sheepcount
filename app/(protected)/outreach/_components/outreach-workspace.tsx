"use client";

import { useMemo, useState } from "react";
import {
  CalendarCheck,
  Megaphone,
  PhoneCall,
  Plus,
  Search,
  Target,
  UserCheck,
  UsersRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DirectorySummaryStrip,
  DirectoryTitleCard,
} from "@/components/ui/directory-page-header";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Person } from "@/lib/people";
import type {
  OutreachCampaign,
  OutreachContact,
  OutreachData,
} from "@/lib/supabase/outreach";
import { cn } from "@/lib/utils";
import {
  buildCampaignProgress,
  filterContacts,
  groupEncounters,
  matchesView,
  type OutreachFilters,
  type OutreachView,
} from "../_lib/summary";
import type { OutreachActions } from "../_lib/use-outreach";
import { CampaignCard } from "./campaign-card";
import { CampaignDialog } from "./campaign-dialog";
import { ContactHistoryDialog } from "./contact-history-dialog";
import { ContactsTable, type ContactAction } from "./contacts-table";
import { DeleteContactDialog } from "./delete-contact-dialog";
import { EditContactDialog } from "./edit-contact-dialog";
import { MergeContactDialog } from "./merge-contact-dialog";
import { MoveToPeopleDialog } from "./move-to-people-dialog";
import { RecordMeetingDialog } from "./record-meeting-dialog";

const PAGE_SIZE = 25;

const VIEWS: { value: OutreachView; label: string }[] = [
  { value: "all", label: "All Contacts" },
  { value: "follow_up", label: "Follow up" },
  { value: "no_details", label: "Name only" },
  { value: "in_people", label: "In People" },
];

export type OutreachWorkspaceProps = {
  data: OutreachData;
  people: Person[];
  isAdmin: boolean;
  isSaving: boolean;
  actions: OutreachActions;
  onViewPerson: (personId: string) => void;
};

export function OutreachWorkspace({
  data,
  people,
  isAdmin,
  isSaving,
  actions,
  onViewPerson,
}: OutreachWorkspaceProps) {
  const { campaigns, contacts, encounters } = data;
  const [filters, setFilters] = useState<OutreachFilters>({
    search: "",
    view: "all",
    campaignId: "all",
  });
  const [page, setPage] = useState(1);
  const [isRecording, setIsRecording] = useState(false);
  const [campaignForm, setCampaignForm] = useState<{
    campaign: OutreachCampaign | null;
  } | null>(null);
  const [active, setActive] = useState<{
    action: ContactAction;
    contactId: string;
  } | null>(null);

  const encountersByContact = useMemo(
    () => groupEncounters(encounters),
    [encounters],
  );
  const progress = useMemo(() => buildCampaignProgress(data), [data]);
  const campaignNames = useMemo(
    () => new Map(campaigns.map(c => [c.id, c.name])),
    [campaigns],
  );
  const personNames = useMemo(
    () => new Map(people.map(p => [p.id, p.name])),
    [people],
  );
  const filtered = useMemo(
    () => filterContacts(contacts, encountersByContact, filters),
    [contacts, encountersByContact, filters],
  );
  const countView = (view: OutreachView) =>
    contacts.filter(contact => matchesView(contact, view)).length;

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const firstRow = (safePage - 1) * PAGE_SIZE;

  const updateFilters = (next: Partial<OutreachFilters>) => {
    setFilters(current => ({ ...current, ...next }));
    setPage(1);
  };

  const activeContact = active
    ? (contacts.find(c => c.id === active.contactId) ?? null)
    : null;
  const close = () => setActive(null);
  const openFor = (action: ContactAction, contact: OutreachContact) =>
    setActive({ action, contactId: contact.id });
  const isLogging = active?.action === "log" && activeContact !== null;

  return (
    <div className="space-y-5 pb-4">
      <DirectoryTitleCard
        title="Outreach"
        description="Record the people you meet and follow your outreach targets."
        icon={Megaphone}
        secondaryAction={
          isAdmin
            ? {
                label: "New Campaign",
                icon: Target,
                onClick: () => setCampaignForm({ campaign: null }),
              }
            : undefined
        }
        action={{
          label: "Record Contact",
          icon: Plus,
          onClick: () => setIsRecording(true),
        }}
      />

      <DirectorySummaryStrip
        ariaLabel="Outreach summary"
        columns={4}
        items={[
          { label: "People Met", value: contacts.length, icon: UsersRound },
          { label: "Meetings", value: encounters.length, icon: CalendarCheck },
          {
            label: "To Follow Up",
            value: countView("follow_up"),
            icon: PhoneCall,
          },
          {
            label: "Now in People",
            value: countView("in_people"),
            icon: UserCheck,
          },
        ]}
      />

      {campaigns.length > 0 ? (
        <section aria-label="Campaigns" className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">Campaigns</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {campaigns.map(campaign => {
              const selected = filters.campaignId === campaign.id;
              return (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  progress={
                    progress.get(campaign.id) ?? {
                      reached: 0,
                      withoutDetails: 0,
                    }
                  }
                  selected={selected}
                  onSelect={() =>
                    updateFilters({
                      campaignId: selected ? "all" : campaign.id,
                    })
                  }
                  onEdit={
                    isAdmin ? () => setCampaignForm({ campaign }) : undefined
                  }
                />
              );
            })}
          </div>
        </section>
      ) : null}

      <section aria-label="Outreach contacts" className="space-y-4">
        <Tabs
          value={filters.view}
          onValueChange={view => updateFilters({ view: view as OutreachView })}
        >
          <TabsList aria-label="Filter contacts">
            {VIEWS.map(view => (
              <TabsTrigger key={view.value} value={view.value}>
                {view.label}
                <span
                  className={cn(
                    "ml-1 min-w-6 rounded-full bg-muted px-1.5 py-0.5 text-xs tabular-nums",
                    filters.view === view.value &&
                      "bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]",
                  )}
                >
                  {countView(view.value)}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-border/80 bg-background px-3 shadow-sm focus-within:ring-2 focus-within:ring-[var(--accent-color)]">
            <Search
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search contacts"
              placeholder="Search name, phone, social media, or place..."
              value={filters.search}
              onChange={event => updateFilters({ search: event.target.value })}
              className="h-10 border-0 bg-transparent px-0 text-foreground shadow-none placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>
          <Select
            value={filters.campaignId}
            onValueChange={campaignId => updateFilters({ campaignId })}
          >
            <SelectTrigger
              aria-label="Filter by campaign"
              className="min-h-11 w-full rounded-xl bg-background shadow-sm lg:w-56"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All campaigns</SelectItem>
              {campaigns.map(campaign => (
                <SelectItem key={campaign.id} value={campaign.id}>
                  {campaign.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <ContactsTable
          contacts={filtered.slice(firstRow, firstRow + PAGE_SIZE)}
          hasAnyContacts={contacts.length > 0}
          encountersByContact={encountersByContact}
          campaignNames={campaignNames}
          isAdmin={isAdmin}
          onAction={openFor}
          onViewPerson={onViewPerson}
        />

        {filtered.length > 0 ? (
          <div className="flex items-center justify-between gap-3 px-1">
            <p className="text-sm tabular-nums text-muted-foreground">
              Showing {firstRow + 1}–
              {Math.min(firstRow + PAGE_SIZE, filtered.length)} of{" "}
              {filtered.length}
            </p>
            {totalPages > 1 ? (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl"
                  disabled={safePage <= 1}
                  onClick={() => setPage(safePage - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage(safePage + 1)}
                >
                  Next
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <RecordMeetingDialog
        open={isRecording || isLogging}
        onOpenChange={open => {
          if (open) return;
          setIsRecording(false);
          close();
        }}
        contact={isLogging ? activeContact : null}
        defaultCampaignId={
          filters.campaignId === "all" ? null : filters.campaignId
        }
        campaigns={campaigns}
        people={people}
        isSaving={isSaving}
        onRecord={actions.record}
      />

      {campaignForm ? (
        <CampaignDialog
          campaign={campaignForm.campaign}
          isSaving={isSaving}
          onClose={() => setCampaignForm(null)}
          onSave={actions.saveCampaign}
        />
      ) : null}

      {activeContact && active?.action === "history" ? (
        <ContactHistoryDialog
          contact={activeContact}
          encounters={encountersByContact.get(activeContact.id) ?? []}
          campaignNames={campaignNames}
          personNames={personNames}
          onClose={close}
          onLogMeeting={() => openFor("log", activeContact)}
        />
      ) : null}
      {activeContact && active?.action === "edit" ? (
        <EditContactDialog
          key={activeContact.id}
          contact={activeContact}
          isSaving={isSaving}
          onClose={close}
          onSave={actions.updateContact}
        />
      ) : null}
      {activeContact && active?.action === "move" ? (
        <MoveToPeopleDialog
          contact={activeContact}
          people={people}
          isSaving={isSaving}
          onClose={close}
          onMove={actions.moveToPeople}
        />
      ) : null}
      {activeContact && active?.action === "merge" ? (
        <MergeContactDialog
          contact={activeContact}
          contacts={contacts}
          isSaving={isSaving}
          onClose={close}
          onMerge={actions.mergeContacts}
        />
      ) : null}
      {activeContact && active?.action === "delete" ? (
        <DeleteContactDialog
          contact={activeContact}
          isSaving={isSaving}
          onClose={close}
          onDelete={actions.removeContact}
        />
      ) : null}
    </div>
  );
}
