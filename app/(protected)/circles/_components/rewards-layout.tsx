"use client";

import type { ReactNode } from "react";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import { Award, Gift, Package, Repeat2, Settings } from "lucide-react";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

const managementLinks = [
  { value: "catalog", label: "Catalog", icon: Package },
  { value: "redemptions", label: "Redemptions", icon: Repeat2 },
  { value: "settings", label: "Shop settings", icon: Settings },
];

export function RewardsLayout({
  section,
  onSectionChange,
  shopTab,
  onShopTabChange,
  shop,
  personal,
}: {
  section: string;
  onSectionChange: (section: string) => void;
  shopTab: string;
  onShopTabChange: (tab: string) => void;
  shop: ReactNode;
  personal: ReactNode;
}) {
  const navigationClass =
    "flex min-h-12 w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]";
  return (
    <Tabs
      value={section}
      onValueChange={onSectionChange}
      orientation="vertical"
      className="gap-4 lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)] lg:items-stretch"
    >
      <aside className="rounded-xl border bg-card p-3 lg:py-5">
        <TabsPrimitive.List aria-label="Reward types" className="space-y-1">
          <TabsPrimitive.Trigger
            value="shop"
            className={cn(
              navigationClass,
              "data-[state=active]:bg-[var(--accent-color-soft)] data-[state=active]:font-semibold data-[state=active]:text-[var(--accent-color-strong)] dark:data-[state=active]:text-[var(--accent-color)]",
            )}
          >
            <Gift className="size-5 shrink-0" aria-hidden="true" />
            Reward shop
          </TabsPrimitive.Trigger>
          <TabsPrimitive.Trigger
            value="levels"
            className={cn(
              navigationClass,
              "data-[state=active]:bg-[var(--accent-color-soft)] data-[state=active]:font-semibold data-[state=active]:text-[var(--accent-color-strong)] dark:data-[state=active]:text-[var(--accent-color)]",
            )}
          >
            <Award className="size-5 shrink-0" aria-hidden="true" />
            Personal rewards &amp; milestones
          </TabsPrimitive.Trigger>
        </TabsPrimitive.List>
        <div className="mx-2 my-5 border-t" />
        <p className="mb-4 px-2 text-sm text-muted-foreground">
          Shop management
        </p>
        <nav
          aria-label="Shop management"
          className="grid grid-cols-1 gap-1 sm:grid-cols-3 lg:grid-cols-1"
        >
          {managementLinks.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-current={
                section === "shop" && shopTab === value ? "page" : undefined
              }
              className={navigationClass}
              onClick={() => {
                onSectionChange("shop");
                onShopTabChange(value);
              }}
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <TabsContent value="shop">{shop}</TabsContent>
      <TabsContent value="levels">{personal}</TabsContent>
    </Tabs>
  );
}
