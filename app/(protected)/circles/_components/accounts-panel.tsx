"use client";

import Link from "next/link";
import { KeyRound, Power, Search, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { CirclesAccount } from "@/lib/supabase/circles-accounts";

export type AccountRow = {
  account: CirclesAccount;
  name: string;
  group?: { name: string };
};

export function AccountsPanel({
  rows,
  totalAccounts,
  query,
  onQueryChange,
  busyId,
  onReset,
  onToggleAccess,
}: {
  rows: AccountRow[];
  totalAccounts: number;
  query: string;
  onQueryChange: (query: string) => void;
  busyId: string;
  onReset: (row: AccountRow) => void;
  onToggleAccess: (row: AccountRow) => void;
}) {
  return (
    <Card className="gap-6">
      <CardHeader className="flex flex-col gap-4 p-4 pb-0 sm:flex-row sm:items-center sm:justify-between lg:p-6 lg:pb-0">
        <div className="flex min-w-0 items-center gap-4">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color)] lg:size-16">
            <UsersRound className="size-8" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold">Accounts</h2>
            <p className="text-sm text-muted-foreground">
              Manage member accounts, cell groups, and access.
            </p>
          </div>
        </div>
        <div className="relative w-full sm:max-w-xs lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Search accounts"
            value={query}
            onChange={event => onQueryChange(event.target.value)}
            placeholder="Search name, username, or group"
            className="h-10 rounded-xl pl-9"
          />
        </div>
      </CardHeader>
      <CardContent className="px-4 [&:last-child]:pb-4 lg:px-6 lg:[&:last-child]:pb-6">
        {rows.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            {totalAccounts
              ? "No accounts match your search."
              : "No Circles accounts yet. Create the first one to get started."}
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border">
            <Table aria-label="Circles accounts" className="min-w-[960px]">
              <TableHeader className="bg-[var(--accent-color-soft)] [&_tr]:border-0">
                <TableRow className="hover:bg-transparent">
                  <TableHead scope="col" className="px-4 font-semibold">
                    Person
                  </TableHead>
                  <TableHead scope="col" className="font-semibold">
                    Username
                  </TableHead>
                  <TableHead scope="col" className="font-semibold">
                    Cell Group
                  </TableHead>
                  <TableHead scope="col" className="font-semibold">
                    Status
                  </TableHead>
                  <TableHead scope="col" className="px-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(row => {
                  const { account, name, group } = row;
                  const active = account.status === "active";
                  const busy = busyId === account.id;
                  const initials = name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map(part => part[0])
                    .join("")
                    .toUpperCase();
                  return (
                    <TableRow key={account.id}>
                      <TableCell className="px-4 py-1.5">
                        <Link
                          href={`/people/${account.personId}`}
                          className="inline-flex items-center gap-4 rounded-md font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
                        >
                          <span
                            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent-color-soft)] text-xs font-semibold text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]"
                            aria-hidden="true"
                          >
                            {initials}
                          </span>
                          {name}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {account.loginId ? (
                          <span className="font-mono">{account.loginId}</span>
                        ) : (
                          <span className="text-muted-foreground">
                            Uses own email
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {group ? (
                          <span className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium">
                            <UsersRound className="size-4" aria-hidden="true" />
                            {group.name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">None</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className={
                            active
                              ? account.mustChangePassword
                                ? "gap-1.5 bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
                                : "gap-1.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                              : "gap-1.5 bg-muted text-muted-foreground"
                          }
                        >
                          <span
                            className="size-1.5 rounded-full bg-current"
                            aria-hidden="true"
                          />
                          {!active
                            ? "Off"
                            : account.mustChangePassword
                              ? "Temporary password"
                              : "Active"}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-1.5">
                        <div className="flex justify-end gap-3">
                          {active && account.kind === "generated" && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => onReset(row)}
                              aria-label={`Reset password for ${name}`}
                            >
                              <KeyRound aria-hidden="true" /> Reset password
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => onToggleAccess(row)}
                            aria-label={
                              active
                                ? `Turn off access for ${name}`
                                : `Restore access for ${name}`
                            }
                          >
                            <Power aria-hidden="true" />
                            {active ? "Turn off" : "Restore access"}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
