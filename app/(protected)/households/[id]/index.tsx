"use client";

import { PageSkeleton } from "@/components/page-skeleton";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Home,
  Info,
  LayoutGrid,
  ChevronRight,
  Users,
  Plus,
  Calendar,
  ArrowLeft,
  BookOpen,
  UserPlus,
  Edit2,
  Pencil,
  Trash2,
  Crown,
  GitBranch,
} from "lucide-react";
import {
  usePeople,
  type HouseholdOtherResident,
  type Person,
} from "@/lib/people";
import { useBibleStudy } from "@/lib/bible-study";
import { HouseholdStudyCard } from "../_components/household-study-card";
import Link from "next/link";
import { AddHouseholdMemberDialog } from "../_components/add-household-member-dialog";
import { AddExistingHouseholdMemberDialog } from "../_components/add-existing-household-member-dialog";
import { HouseholdFamilyTree } from "../_components/household-family-tree";
import { EditHouseholdDialog } from "../_components/edit-household-dialog";
import { OtherResidentDialog } from "../_components/other-resident-dialog";
import { RemoveHouseholdMemberDialog } from "../_components/remove-household-member-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface HouseholdDetailsProps {
  householdId: string;
  onBack: () => void;
}

// --- Dialog Component for Setting Role (Dual Mode Applied) ---
interface SetRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person: Person | null;
  onRoleSet: (personId: string, role: string) => void;
}

function SetRoleDialog({
  open,
  onOpenChange,
  person,
  onRoleSet,
}: SetRoleDialogProps) {
  const [selectedRole, setSelectedRole] = useState(person?.role || "Member");

  const handleSave = () => {
    if (person) {
      onRoleSet(person.id, selectedRole);
      onOpenChange(false);
    }
  };

  if (!person) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* DialogContent: Apply dual-mode background and border */}
      <DialogContent className="sm:max-w-[425px] bg-white text-slate-900 border-slate-200 dark:bg-zinc-800 dark:text-white dark:border-zinc-700">
        <DialogHeader>
          <DialogTitle className="dark:text-white">
            Set Role for {person.name}
          </DialogTitle>
          <DialogDescription className="text-slate-600 dark:text-zinc-400">
            Define the primary role of this person within the household unit.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            {/* Label color */}
            <Label
              htmlFor="role"
              className="text-right text-slate-700 dark:text-zinc-300"
            >
              Role
            </Label>
            {/* Select component styling (assuming SelectTrigger/Content handle light/dark mode internally, using overrides for safety) */}
            <Select value={selectedRole} onValueChange={setSelectedRole}>
              <SelectTrigger
                id="role"
                // Override select colors for dark mode clarity
                className="col-span-3 bg-white text-slate-900 border-slate-300 focus:ring-[var(--accent-color)] dark:bg-zinc-700 dark:text-white dark:border-zinc-600 dark:focus:ring-[var(--accent-color)]"
              >
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              {/* SelectContent component relies on global styling, but here is a reminder for its dark mode look */}
              <SelectContent>
                <SelectItem value="Head">Head</SelectItem>
                <SelectItem value="Spouse">Spouse</SelectItem>
                <SelectItem value="Child">Child</SelectItem>
                <SelectItem value="Single">Single</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          {/* Button styling (Dual Mode) */}
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-700"
          >
            Cancel
          </Button>
          <Button
            className="bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]"
            onClick={handleSave}
          >
            Save Role
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
// ---------------------------------------------

export function HouseholdDetails({
  householdId,
  onBack,
}: HouseholdDetailsProps) {
  const router = useRouter();
  const {
    hydrated,
    getHousehold,
    getHouseholdMembers,
    getHouseholdHead,
    getOtherResidents,
    updatePerson,
    removeFromHousehold,
    deleteOtherResident,
    people,
    isSaving,
  } = usePeople();
  const {
    groups,
    hydrated: studyHydrated,
    getGroupMembers,
    getHouseholdBibleStudy,
  } = useBibleStudy();
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [isAddExistingOpen, setIsAddExistingOpen] = useState(false);
  const [isEditHouseholdOpen, setIsEditHouseholdOpen] = useState(false);
  const [isOtherResidentOpen, setIsOtherResidentOpen] = useState(false);
  const [editingResident, setEditingResident] =
    useState<HouseholdOtherResident | null>(null);
  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false);
  const [personToSetRole, setPersonToSetRole] = useState<Person | null>(null);
  const [personToRemove, setPersonToRemove] = useState<Person | null>(null);
  const [membersTab, setMembersTab] = useState("directory");
  const [pageTab, setPageTab] = useState("overview");

  if (!hydrated || !studyHydrated) {
    return <PageSkeleton message="Loading household..." />;
  }

  const household = getHousehold(householdId);
  const members = getHouseholdMembers(householdId);
  const householdHead = getHouseholdHead(householdId);
  const otherResidents = getOtherResidents(householdId);

  // --- Not Found State (Dual Mode) ---
  if (!household) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="Back to households"
            className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-700"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <h1 className="text-slate-900 dark:text-white">
            Household Not Found
          </h1>
        </div>
        <Card className="bg-white border-slate-200 dark:bg-zinc-800 dark:border-zinc-700">
          <CardContent className="p-8 text-center text-slate-500 dark:text-zinc-500">
            The requested household could not be found.
          </CardContent>
        </Card>
      </div>
    );
  }

  // --- Bible Study (host household) ---
  const hostedBibleStudy =
    getHouseholdBibleStudy(householdId) ??
    groups
      .filter(g => g.householdId === householdId)
      .sort((a, b) => b.startDate.localeCompare(a.startDate))[0];

  const bibleStudyMemberRows = hostedBibleStudy
    ? getGroupMembers(hostedBibleStudy.id)
        .map(m => people.find(p => p.id === m.personId))
        .filter((p): p is Person => Boolean(p))
    : [];

  const handleOpenRoleDialog = (person: Person) => {
    setPersonToSetRole(person);
    setIsRoleDialogOpen(true);
  };

  const handleRoleSet = async (personId: string, role: string) => {
    await updatePerson(personId, { role });
  };

  const handleRemoveMember = async () => {
    if (!personToRemove) return;
    const removed = await removeFromHousehold(personToRemove.id);
    if (removed) {
      setPersonToRemove(null);
    }
  };

  const handleOpenOtherResident = (resident?: HouseholdOtherResident) => {
    setEditingResident(resident ?? null);
    setIsOtherResidentOpen(true);
  };

  const handleDeleteResident = async (residentId: string) => {
    await deleteOtherResident(residentId);
  };

  const DualModeButtonClass =
    "rounded-xl bg-[var(--accent-color)] text-[var(--accent-color-foreground)] hover:bg-[var(--accent-color-muted)]";

  const membersCard = (
    <Card className="min-w-0 rounded-2xl border-slate-200/80 bg-white shadow-none dark:border-zinc-800 dark:bg-zinc-900">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
              <Users className="size-7" />
            </span>
            <div>
              <h2 className="text-lg text-slate-900 dark:text-white font-bold tracking-tight">
                Household Members
              </h2>
              <CardDescription className="text-slate-600 dark:text-zinc-400">
                {members.length} church member
                {members.length !== 1 ? "s" : ""}
                {otherResidents.length > 0
                  ? ` · ${otherResidents.length} other resident${otherResidents.length !== 1 ? "s" : ""}`
                  : ""}
              </CardDescription>
            </div>
          </div>
          {membersTab === "directory" && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsAddExistingOpen(true)}
                className="rounded-lg border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-white dark:hover:bg-zinc-700"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Existing
              </Button>
              <Button
                size="sm"
                onClick={() => setIsAddMemberOpen(true)}
                className={DualModeButtonClass}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Member
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs
          value={membersTab}
          onValueChange={setMembersTab}
          className="space-y-6"
        >
          <TabsList aria-label="Member views">
            <TabsTrigger value="directory">
              <LayoutGrid className="mr-1.5 hidden h-4 w-4 sm:inline" />
              Directory
            </TabsTrigger>
            <TabsTrigger value="tree">
              <GitBranch className="mr-1.5 hidden h-4 w-4 sm:inline" />
              Family Tree
            </TabsTrigger>
          </TabsList>

          <TabsContent value="directory" className="mt-0 space-y-6">
            <div>
              <h3 className="mb-3 text-sm font-medium text-slate-700 dark:text-zinc-300">
                Church Members
              </h3>
              {members.length > 0 ? (
                <div className="border border-slate-200/60 rounded-xl overflow-hidden dark:border-zinc-700/60">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50/50 hover:bg-slate-100 dark:bg-zinc-700/50 dark:hover:bg-zinc-700/60">
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Name
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Role
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Age
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map(member => (
                        <TableRow
                          key={member.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/50"
                        >
                          <TableCell className="font-medium text-slate-900 dark:text-white">
                            <button
                              type="button"
                              className="flex items-center gap-3 text-left hover:underline"
                              onClick={() =>
                                router.push(`/people/${member.id}`)
                              }
                            >
                              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-zinc-700 flex items-center justify-center shadow-sm">
                                <span className="text-white">
                                  {member.name.charAt(0)}
                                </span>
                              </div>
                              {member.name}
                            </button>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                member.role === "Head" ? "default" : "secondary"
                              }
                              className={
                                member.role === "Head"
                                  ? "rounded-full bg-slate-900 text-white dark:bg-zinc-200 dark:text-zinc-900"
                                  : "rounded-full bg-slate-100 text-slate-900 dark:bg-zinc-800 dark:text-white"
                              }
                            >
                              {member.role}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-slate-600 dark:text-zinc-400">
                            {member.age}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-lg text-slate-700 hover:bg-slate-100 dark:text-white dark:hover:bg-zinc-700/70"
                                onClick={() => handleOpenRoleDialog(member)}
                              >
                                <Edit2 className="w-4 h-4 mr-1" /> Set Role
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                                disabled={isSaving}
                                aria-label={`Remove ${member.name} from household`}
                                onClick={() => setPersonToRemove(member)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 border border-dashed border-slate-300 rounded-xl dark:text-zinc-500 dark:border-zinc-600">
                  No church members assigned to this household yet.
                </div>
              )}
            </div>

            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-medium text-slate-700 dark:text-zinc-300">
                    Other Residents
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-500 mt-0.5">
                    People living here who have not attended church yet.
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleOpenOtherResident()}
                  variant="outline"
                  className="shrink-0 rounded-xl"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Resident
                </Button>
              </div>
              {otherResidents.length > 0 ? (
                <div className="border border-slate-200/60 rounded-xl overflow-hidden dark:border-zinc-700/60">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-amber-50/50 dark:bg-amber-900/20">
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Name
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Relation
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Contact
                        </TableHead>
                        <TableHead className="text-slate-600 dark:text-zinc-300">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {otherResidents.map(resident => (
                        <TableRow
                          key={resident.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/50"
                        >
                          <TableCell className="font-medium text-slate-900 dark:text-white">
                            <span className="flex items-center gap-3">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-400 text-white">
                                {resident.name.charAt(0)}
                              </span>
                              {resident.name}
                            </span>
                            {resident.notes && (
                              <p className="text-xs text-slate-500 dark:text-zinc-500 font-normal mt-0.5">
                                {resident.notes}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-slate-600 dark:text-zinc-400">
                            {resident.relation}
                          </TableCell>
                          <TableCell className="text-slate-600 dark:text-zinc-400 text-sm">
                            {resident.phone || "—"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-lg"
                                disabled={isSaving}
                                aria-label={`Edit ${resident.name}`}
                                onClick={() =>
                                  handleOpenOtherResident(resident)
                                }
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="rounded-lg text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
                                disabled={isSaving}
                                aria-label={`Delete ${resident.name}`}
                                onClick={() =>
                                  handleDeleteResident(resident.id)
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500 border border-dashed border-slate-300 rounded-xl dark:text-zinc-500 dark:border-zinc-600">
                  No other residents listed.
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="tree" className="mt-0">
            <HouseholdFamilyTree members={members} residents={otherResidents} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );

  return (
    <div className="relative isolate space-y-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-52 rounded-t-[50%] bg-gradient-to-bl from-[var(--accent-color-soft)] via-transparent to-transparent"
      />
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground"
      >
        <span>Life Groups</span>
        <ChevronRight className="size-3.5" />
        <Link
          href="/households"
          className="hover:text-foreground hover:underline"
        >
          Households
        </Link>
        <ChevronRight className="size-3.5" />
        <span aria-current="page">{household.name}</span>
      </nav>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={onBack}
            aria-label="Back to households"
            className="shrink-0 rounded-2xl"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <span className="hidden size-16 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)] sm:flex">
            <Users className="size-8" />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
              {household.name}
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-zinc-400 sm:text-base">
              Household details, members, and study group
            </p>
          </div>
        </div>
        <Button
          className={DualModeButtonClass}
          onClick={() => setIsEditHouseholdOpen(true)}
        >
          <Pencil className="mr-2 size-4" />
          Edit Household
        </Button>
      </header>
      <Tabs
        value={pageTab}
        onValueChange={value => {
          setPageTab(value);
          setMembersTab(value === "family-tree" ? "tree" : "directory");
        }}
        className="space-y-5"
      >
        <TabsList aria-label="Household sections">
          <TabsTrigger value="overview">
            <LayoutGrid />
            Overview
          </TabsTrigger>
          <TabsTrigger value="members">
            <Users />
            Members{" "}
            <Badge
              variant="secondary"
              className="ml-1 rounded-full bg-slate-100 dark:bg-zinc-800"
            >
              {members.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="study-group">
            <BookOpen />
            Study Group{" "}
            <Badge
              variant="secondary"
              className="ml-1 rounded-full bg-slate-100 dark:bg-zinc-800"
            >
              {hostedBibleStudy ? 1 : 0}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="family-tree">
            <GitBranch />
            Family Tree
          </TabsTrigger>
        </TabsList>
        <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,2.15fr)_minmax(280px,1fr)]">
          <div className="min-w-0">
            <TabsContent value="overview" className="mt-0">
              {membersCard}
            </TabsContent>
            <TabsContent value="members" className="mt-0">
              {membersCard}
            </TabsContent>
            <TabsContent value="family-tree" className="mt-0">
              {membersCard}
            </TabsContent>
            <TabsContent value="study-group" className="mt-0 space-y-5">
              <HouseholdStudyCard
                group={hostedBibleStudy}
                householdId={householdId}
              />
              {hostedBibleStudy && (
                <Card className="rounded-2xl border-slate-200/80 shadow-none dark:border-zinc-800">
                  <CardHeader>
                    <h2 className="text-xl font-bold tracking-tight">
                      Study Group Participants
                    </h2>
                    <CardDescription>
                      {bibleStudyMemberRows.length} participant
                      {bibleStudyMemberRows.length !== 1 ? "s" : ""}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {bibleStudyMemberRows.length ? (
                      <ul className="divide-y divide-border">
                        {bibleStudyMemberRows.map(person => (
                          <li key={person.id}>
                            <Link
                              className="flex items-center gap-3 py-3 font-medium hover:underline"
                              href={`/people/${person.id}`}
                            >
                              <span className="flex size-9 items-center justify-center rounded-xl bg-slate-900 text-white">
                                {person.name.charAt(0)}
                              </span>
                              {person.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No participants yet.
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </div>
          <aside className="min-w-0 space-y-5" aria-label="Household summary">
            {pageTab !== "study-group" && (
              <HouseholdStudyCard
                group={hostedBibleStudy}
                householdId={householdId}
              />
            )}
            <Card className="rounded-2xl border-slate-200/80 shadow-none dark:border-zinc-800">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
                    <Info className="size-6" />
                  </span>
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">
                      Quick Info
                    </h2>
                    <CardDescription className="mt-1">
                      Key details about this household.
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  {[
                    {
                      icon: Home,
                      label: "Address",
                      value: household.address || "No address on file",
                    },
                    {
                      icon: Crown,
                      label: "Head of Family",
                      value: householdHead?.name ?? "Not assigned",
                    },
                    {
                      icon: Calendar,
                      label: "Created",
                      value: new Date(household.createdDate).toLocaleDateString(
                        "en-US",
                        {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "UTC",
                        },
                      ),
                    },
                  ].map(({ icon: Icon, label, value }) => (
                    <div
                      key={label}
                      className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start gap-4"
                    >
                      <dt className="flex items-center gap-3 text-slate-600 dark:text-zinc-400">
                        <Icon className="size-5 shrink-0" />
                        {label}
                      </dt>
                      <dd className="break-words border-b border-border pb-3 font-medium text-slate-950 dark:text-white">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </aside>
        </div>
      </Tabs>
      <EditHouseholdDialog
        open={isEditHouseholdOpen}
        onOpenChange={setIsEditHouseholdOpen}
        household={household}
        members={members}
        currentHead={householdHead}
      />

      <OtherResidentDialog
        open={isOtherResidentOpen}
        onOpenChange={open => {
          setIsOtherResidentOpen(open);
          if (!open) setEditingResident(null);
        }}
        householdId={household.id}
        householdName={household.name}
        resident={editingResident}
      />

      <AddExistingHouseholdMemberDialog
        open={isAddExistingOpen}
        onOpenChange={setIsAddExistingOpen}
        householdId={household.id}
        householdName={household.name}
      />

      <AddHouseholdMemberDialog
        open={isAddMemberOpen}
        onOpenChange={setIsAddMemberOpen}
        householdId={household.id}
        householdName={household.name}
      />

      <SetRoleDialog
        open={isRoleDialogOpen}
        onOpenChange={setIsRoleDialogOpen}
        key={personToSetRole?.id ?? "no-person"}
        person={personToSetRole}
        onRoleSet={handleRoleSet}
      />

      <RemoveHouseholdMemberDialog
        open={personToRemove !== null}
        onOpenChange={open => {
          if (!open) setPersonToRemove(null);
        }}
        personName={personToRemove?.name ?? ""}
        householdName={household.name}
        onConfirm={handleRemoveMember}
        isLoading={isSaving}
      />
    </div>
  );
}
