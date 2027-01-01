"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CircleDashed,
  ExternalLink,
  Gift,
  KeyRound,
  Loader2,
  Search,
  Target,
  UserRoundCheck,
  UserRoundPlus,
  UserRoundX,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { useTenant } from "@/app/providers/tenant-provider";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  DirectorySummaryStrip,
  DirectoryTitleCard,
} from "@/components/ui/directory-page-header";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGroupsMinistry } from "@/lib/groups-ministry";
import { usePeople } from "@/lib/people";
import { hasFeature } from "@/lib/subscription/entitlements";
import { useEntitlements } from "@/lib/subscription/use-entitlements";
import {
  fetchCirclesAccounts,
  getCirclesUrl,
  setCirclesAccountStatus,
  type CirclesAccount,
} from "@/lib/supabase/circles-accounts";
import { createClient } from "@/lib/supabase/client";
import { getOrganizationId } from "@/lib/supabase/tenant";
import { requestCirclesAccount } from "./actions";
import { OrganizationRewards } from "./_components/organization-rewards";
import { OrganizationChallenges } from "./_components/organization-challenges";
import { CreateAccountDialog } from "./_components/create-account-dialog";
import {
  CredentialsDialog,
  type CirclesCredentials,
} from "./_components/credentials-dialog";

type PendingAction = {
  type: "reset" | "disable";
  account: CirclesAccount;
  personName: string;
};

const errorMessage = (error: unknown) =>
  (error as { message?: string } | null)?.message || "Please try again.";

export function CirclesView() {
  const { tenant } = useTenant();
  const { entitlements, isLoading } = useEntitlements();

  if (isLoading) return <LoadingState />;

  const enabled =
    hasFeature(entitlements, "circles_access") &&
    tenant?.tenant.status === "active";
  if (!enabled || tenant?.profile.role !== "admin") {
    return (
      <div className="space-y-4">
        <h1>Circles</h1>
        <Card>
          <CardHeader>
            <CardTitle>
              {enabled ? "Administrators only" : "Pro feature"}
            </CardTitle>
            <CardDescription>
              {enabled
                ? "Ask an organization administrator to manage Circles accounts."
                : "Circles accounts are available to active organizations on the Pro plan."}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return <CirclesAccounts organizationId={getOrganizationId(tenant)!} />;
}

function LoadingState() {
  return (
    <div className="flex items-center justify-center py-12 text-muted-foreground">
      <Loader2 className="mr-2 size-4 animate-spin" /> Loading Circles accounts…
    </div>
  );
}

function CirclesAccounts({ organizationId }: { organizationId: string }) {
  const supabase = useMemo(() => createClient(), []);
  const { people, hydrated: peopleReady } = usePeople();
  const {
    cellGroups,
    cellGroupMembers,
    cellGroupLeaders,
    assignCellGroupMember,
    hydrated: groupsReady,
  } = useGroupsMinistry();

  const [accounts, setAccounts] = useState<CirclesAccount[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [credentials, setCredentials] = useState<CirclesCredentials | null>(
    null,
  );
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    try {
      setAccounts(await fetchCirclesAccounts(supabase, organizationId));
      setLoadError("");
    } catch (error) {
      setLoadError(errorMessage(error));
    }
  }, [organizationId, supabase]);

  useEffect(() => {
    void load();
  }, [load]);

  const peopleById = useMemo(
    () => new Map(people.map(person => [person.id, person])),
    [people],
  );

  // One group per person, preferring an active one.
  const groupByPerson = useMemo(() => {
    const groupsById = new Map(cellGroups.map(group => [group.id, group]));
    const result = new Map<string, (typeof cellGroups)[number]>();
    for (const member of cellGroupMembers) {
      const group = groupsById.get(member.cellGroupId);
      if (!group) continue;
      if (!result.has(member.personId) || group.status === "active") {
        result.set(member.personId, group);
      }
    }
    return result;
  }, [cellGroupMembers, cellGroups]);

  const approvedLeaderIds = useMemo(
    () => new Set(cellGroupLeaders.map(leader => leader.personId)),
    [cellGroupLeaders],
  );

  const personOptions = useMemo(() => {
    const withAccount = new Set(accounts?.map(account => account.personId));
    return people
      .filter(
        person => person.status === "Active" && !withAccount.has(person.id),
      )
      .map(person => ({
        value: person.id,
        label: person.name,
        keywords: person.email,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [accounts, people]);

  const groupOptions = useMemo(
    () =>
      cellGroups
        .filter(group => group.status === "active")
        .map(group => ({ value: group.id, label: group.name })),
    [cellGroups],
  );

  const placementFor = (personId: string) => {
    const group = groupByPerson.get(personId);
    if (group) return `Member of ${group.name}`;
    if (approvedLeaderIds.has(personId)) return "Approved cell group leader";
    return null;
  };

  const createAccount = async (personId: string, chosenGroupId: string) => {
    if (!placementFor(personId)) {
      const member = await assignCellGroupMember(chosenGroupId, personId);
      if (!member) {
        throw new Error(
          "This person could not be added to the cell group, so no account was created.",
        );
      }
    }

    const result = await requestCirclesAccount({ action: "create", personId });
    if ("error" in result) throw new Error(result.error);
    setCreateOpen(false);
    if (result.loginId && result.temporaryPassword) {
      setCredentials({
        personName: peopleById.get(personId)?.name ?? "this person",
        loginId: result.loginId,
        temporaryPassword: result.temporaryPassword,
      });
    } else {
      toast.info("This person already has a Circles account");
    }
    await load();
  };

  const changeStatus = async (
    account: CirclesAccount,
    status: CirclesAccount["status"],
  ) => {
    setBusyId(account.id);
    try {
      await setCirclesAccountStatus(
        supabase,
        organizationId,
        account.id,
        status,
      );
      toast.success(
        status === "active"
          ? "Circles access restored"
          : "Circles access turned off",
      );
      await load();
    } catch (error) {
      toast.error("Circles access was not changed", {
        description: errorMessage(error),
      });
    } finally {
      setBusyId("");
    }
  };

  const resetPassword = async (account: CirclesAccount, personName: string) => {
    setBusyId(account.id);
    try {
      const result = await requestCirclesAccount({
        action: "reset",
        personId: account.personId,
      });
      if ("error" in result) throw new Error(result.error);
      if (result.loginId && result.temporaryPassword) {
        setCredentials({
          personName,
          loginId: result.loginId,
          temporaryPassword: result.temporaryPassword,
        });
      }
      await load();
    } catch (error) {
      toast.error("The password was not reset", {
        description: errorMessage(error),
      });
    } finally {
      setBusyId("");
    }
  };

  const confirmPending = () => {
    if (!pending) return;
    if (pending.type === "reset") {
      void resetPassword(pending.account, pending.personName);
    } else {
      void changeStatus(pending.account, "inactive");
    }
  };

  const ready = accounts !== null && peopleReady && groupsReady;
  const needle = query.trim().toLowerCase();
  const rows = (accounts ?? [])
    .map(account => ({
      account,
      name: peopleById.get(account.personId)?.name ?? "Unknown person",
      group: groupByPerson.get(account.personId),
    }))
    .filter(({ account, name, group }) =>
      `${name} ${account.loginId ?? ""} ${group?.name ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  const activeCount =
    accounts?.filter(account => account.status === "active").length ?? 0;

  return (
    <div className="space-y-6">
      <DirectoryTitleCard
        title="Circles"
        description="Create and manage sign-ins for Circles, where your church shares readings, devotions, and photos."
        icon={CircleDashed}
        actionContent={
          <Button
            variant="outline"
            className="min-h-11 gap-2 rounded-xl bg-card px-5 shadow-sm lg:min-h-9"
            asChild
          >
            <a href={getCirclesUrl()} target="_blank" rel="noreferrer">
              Open Circles <ExternalLink aria-hidden="true" />
            </a>
          </Button>
        }
        action={{
          label: "Create account",
          icon: UserRoundPlus,
          onClick: () => setCreateOpen(true),
          disabled: !ready,
        }}
      />

      {ready && (
        <DirectorySummaryStrip
          ariaLabel="Circles account summary"
          columns={3}
          items={[
            {
              label: "Active accounts",
              value: activeCount,
              icon: UserRoundCheck,
            },
            {
              label: "Access turned off",
              value: accounts.length - activeCount,
              icon: UserRoundX,
            },
            {
              label: "People without an account",
              value: personOptions.length,
              icon: UsersRound,
            },
          ]}
        />
      )}

      <Tabs defaultValue="accounts" className="gap-4">
        <TabsList aria-label="Circles management">
          <TabsTrigger value="accounts">
            <UsersRound aria-hidden="true" />
            Accounts
          </TabsTrigger>
          <TabsTrigger value="challenges">
            <Target aria-hidden="true" />
            Organization Challenges
          </TabsTrigger>
          <TabsTrigger value="rewards">
            <Gift aria-hidden="true" />
            Rewards
          </TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          {loadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 p-4 text-sm"
            >
              <span>Could not load Circles accounts. {loadError}</span>
              <Button variant="outline" size="sm" onClick={() => void load()}>
                Try again
              </Button>
            </div>
          )}

          {!ready ? (
            !loadError && <LoadingState />
          ) : (
            <Card>
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Accounts</CardTitle>
                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    aria-label="Search accounts"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                    placeholder="Search name, username, or group"
                    className="pl-8"
                  />
                </div>
              </CardHeader>
              <CardContent>
                {rows.length === 0 ? (
                  <p className="py-12 text-center text-muted-foreground">
                    {accounts.length
                      ? "No accounts match your search."
                      : "No Circles accounts yet. Create the first one to get started."}
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Person</TableHead>
                        <TableHead>Username</TableHead>
                        <TableHead>Cell group</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rows.map(({ account, name, group }) => {
                        const active = account.status === "active";
                        const busy = busyId === account.id;
                        return (
                          <TableRow key={account.id}>
                            <TableCell className="font-medium">
                              <Link
                                href={`/people/${account.personId}`}
                                className="hover:underline"
                              >
                                {name}
                              </Link>
                            </TableCell>
                            <TableCell>
                              {account.loginId ? (
                                <span className="font-mono">
                                  {account.loginId}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">
                                  Uses own email
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {group?.name ?? (
                                <span className="text-muted-foreground">
                                  None
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={active ? "secondary" : "outline"}>
                                {!active
                                  ? "Off"
                                  : account.mustChangePassword
                                    ? "Temporary password"
                                    : "Active"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex justify-end gap-2">
                                {active && account.kind === "generated" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() =>
                                      setPending({
                                        type: "reset",
                                        account,
                                        personName: name,
                                      })
                                    }
                                  >
                                    <KeyRound /> Reset password
                                  </Button>
                                )}
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() =>
                                    active
                                      ? setPending({
                                          type: "disable",
                                          account,
                                          personName: name,
                                        })
                                      : void changeStatus(account, "active")
                                  }
                                >
                                  {active ? "Turn off" : "Restore access"}
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="challenges">
          <OrganizationChallenges
            key={organizationId}
            organizationId={organizationId}
          />
        </TabsContent>
        <TabsContent value="rewards">
          <OrganizationRewards
            key={organizationId}
            organizationId={organizationId}
          />
        </TabsContent>
      </Tabs>

      <CreateAccountDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        people={personOptions}
        groups={groupOptions}
        placementFor={placementFor}
        onCreate={createAccount}
      />

      <CredentialsDialog
        credentials={credentials}
        onClose={() => setCredentials(null)}
      />

      <AlertDialog
        open={Boolean(pending)}
        onOpenChange={open => {
          if (!open) setPending(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pending?.type === "reset"
                ? `Reset password for ${pending.personName}?`
                : `Turn off Circles access for ${pending?.personName}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pending?.type === "reset"
                ? "Their current password stops working. You will get a new temporary password to share."
                : "They will no longer see your church in Circles. Their posts stay, and you can restore access anytime."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmPending}>
              {pending?.type === "reset" ? "Reset password" : "Turn off access"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
