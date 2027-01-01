"use client";

import { Megaphone } from "lucide-react";
import { useRouter } from "next/navigation";

import { useTenant } from "@/app/providers/tenant-provider";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DirectoryTitleCard } from "@/components/ui/directory-page-header";
import { isMenuItemShownInNavigation } from "@/lib/navigation-visibility";
import { useOrganizationSettings } from "@/lib/organization-settings";
import { usePeople } from "@/lib/people";
import { useEntitlements } from "@/lib/subscription/use-entitlements";
import { OutreachWorkspace } from "./_components/outreach-workspace";
import { useOutreach } from "./_lib/use-outreach";

export function OutreachPage() {
  const router = useRouter();
  const { tenant } = useTenant();
  const { people } = usePeople();
  const { entitlements, isLoading: entitlementsLoading } = useEntitlements();
  const { settings, hydrated: settingsHydrated } = useOrganizationSettings();
  const ready = !entitlementsLoading && settingsHydrated;
  const enabled =
    ready &&
    isMenuItemShownInNavigation("outreach", settings, entitlements.modules);
  const { data, status, isSaving, refresh, actions } = useOutreach(enabled);

  if (!ready || (enabled && status === "loading")) {
    return <PageSkeleton message="Loading..." />;
  }

  if (!enabled || status === "error") {
    return (
      <div className="space-y-6">
        <DirectoryTitleCard
          title="Outreach"
          description="Record the people you meet and follow your outreach targets."
          icon={Megaphone}
        />
        <Card className="border-slate-200/70 dark:border-zinc-700/70">
          <CardContent className="py-16 text-center">
            <Megaphone className="mx-auto size-12 text-slate-300 dark:text-zinc-600" />
            <h2 className="mt-4 text-lg font-medium text-slate-900 dark:text-white">
              {enabled
                ? "Outreach could not be loaded"
                : "Outreach is not enabled"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-zinc-400">
              {enabled
                ? "Check your connection and try again."
                : "This module is managed by your platform administrator. Contact support if you need outreach for your church."}
            </p>
            {enabled ? (
              <Button
                variant="outline"
                className="mt-4 rounded-xl"
                onClick={() => void refresh()}
              >
                Try again
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <OutreachWorkspace
      data={data}
      people={people}
      isAdmin={tenant?.profile?.role === "admin"}
      isSaving={isSaving}
      actions={actions}
      onViewPerson={personId => router.push(`/people/${personId}`)}
    />
  );
}
