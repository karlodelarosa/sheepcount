"use client";

import {
  CalendarPlus,
  Eye,
  Merge,
  MoreHorizontal,
  Pencil,
  Trash2,
  UserCheck,
} from "lucide-react";

import { PersonAvatar } from "@/app/(protected)/people/_components/person-detail-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown/index";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type {
  OutreachContact,
  OutreachEncounter,
} from "@/lib/supabase/outreach";
import { formatOutreachDate, isIdentified } from "../_lib/summary";

export type ContactAction =
  | "history"
  | "log"
  | "edit"
  | "move"
  | "merge"
  | "delete";

export function ContactsTable({
  contacts,
  hasAnyContacts,
  encountersByContact,
  campaignNames,
  isAdmin,
  onAction,
  onViewPerson,
}: {
  contacts: OutreachContact[];
  hasAnyContacts: boolean;
  encountersByContact: Map<string, OutreachEncounter[]>;
  campaignNames: Map<string, string>;
  isAdmin: boolean;
  onAction: (action: ContactAction, contact: OutreachContact) => void;
  onViewPerson: (personId: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
      <Table className="min-w-[920px]">
        <TableHeader>
          <TableRow className="bg-muted/45 hover:bg-muted/45">
            <TableHead scope="col" className="h-11 min-w-[260px] px-4">
              Name
            </TableHead>
            <TableHead scope="col" className="h-11 min-w-44">
              Contact
            </TableHead>
            <TableHead scope="col" className="h-11 min-w-36">
              Place
            </TableHead>
            <TableHead scope="col" className="h-11 min-w-44">
              Last Met
            </TableHead>
            <TableHead scope="col" className="h-11 w-24">
              Meetings
            </TableHead>
            <TableHead scope="col" className="h-11 w-16 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contacts.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="h-36 text-center">
                <p className="font-medium text-foreground">
                  {hasAnyContacts ? "No contacts found" : "No contacts yet"}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {hasAnyContacts
                    ? "Try changing your search or filters."
                    : "Record the first person you met."}
                </p>
              </TableCell>
            </TableRow>
          ) : (
            contacts.map(contact => {
              const encounters = encountersByContact.get(contact.id) ?? [];
              const latest = encounters[0];
              const contactLines = [
                contact.phone,
                contact.socialContact,
                contact.email,
              ].filter(Boolean);

              return (
                <TableRow
                  key={contact.id}
                  className="cursor-pointer text-foreground hover:bg-muted/40"
                  onClick={() => onAction("history", contact)}
                >
                  <TableCell className="px-4 py-2.5 font-medium">
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] focus-visible:ring-offset-2"
                      aria-label={`View ${contact.name}`}
                      onClick={event => {
                        event.stopPropagation();
                        onAction("history", contact);
                      }}
                    >
                      <PersonAvatar name={contact.name} size="md" />
                      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="mr-1 truncate font-semibold">
                          {contact.name}
                        </span>
                        {contact.personId ? (
                          <Badge className="rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                            In People
                          </Badge>
                        ) : contact.wantsFollowUp ? (
                          <Badge className="rounded-md bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                            Follow up
                          </Badge>
                        ) : null}
                        {isIdentified(contact) ? null : (
                          <Badge
                            variant="outline"
                            className="rounded-md text-muted-foreground"
                          >
                            Name only
                          </Badge>
                        )}
                      </span>
                    </button>
                  </TableCell>
                  <TableCell className="max-w-56 text-sm">
                    {contactLines.length > 0 ? (
                      contactLines.slice(0, 2).map((line, index) => (
                        <p
                          key={index}
                          className={
                            index === 0
                              ? "truncate"
                              : "truncate text-xs text-muted-foreground"
                          }
                        >
                          {line}
                        </p>
                      ))
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-sm text-muted-foreground">
                    {contact.place || "—"}
                  </TableCell>
                  <TableCell className="max-w-56 text-sm text-muted-foreground">
                    {latest ? (
                      <>
                        <p className="tabular-nums">
                          {formatOutreachDate(latest.metOn)}
                        </p>
                        {latest.campaignId ? (
                          <p className="truncate text-xs">
                            {campaignNames.get(latest.campaignId)}
                          </p>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="text-sm tabular-nums text-muted-foreground">
                    {encounters.length}
                  </TableCell>
                  <TableCell
                    className="pr-3 text-right"
                    onClick={event => event.stopPropagation()}
                    onKeyDown={event => event.stopPropagation()}
                  >
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11 rounded-lg text-muted-foreground hover:text-foreground"
                          aria-label={`Actions for ${contact.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 rounded-xl"
                      >
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={() => onAction("log", contact)}
                        >
                          <CalendarPlus className="size-4" />
                          Log meeting
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="cursor-pointer rounded-lg"
                          onClick={() => onAction("edit", contact)}
                        >
                          <Pencil className="size-4" />
                          Edit details
                        </DropdownMenuItem>
                        {contact.personId ? (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-lg"
                            onClick={() =>
                              contact.personId && onViewPerson(contact.personId)
                            }
                          >
                            <Eye className="size-4" />
                            View profile
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            className="cursor-pointer rounded-lg"
                            onClick={() => onAction("move", contact)}
                          >
                            <UserCheck className="size-4" />
                            Move to People
                          </DropdownMenuItem>
                        )}
                        {isAdmin ? (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="cursor-pointer rounded-lg"
                              onClick={() => onAction("merge", contact)}
                            >
                              <Merge className="size-4" />
                              Merge duplicate
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              variant="destructive"
                              className="cursor-pointer rounded-lg"
                              onClick={() => onAction("delete", contact)}
                            >
                              <Trash2 className="size-4" />
                              Delete
                            </DropdownMenuItem>
                          </>
                        ) : null}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
