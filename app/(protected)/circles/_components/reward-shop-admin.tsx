"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Gift, RefreshCw, Store } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createClient } from "@/lib/supabase/client";
import {
  loadManagedShop,
  saveShopItem,
  saveShopSettings,
  saveShopTier,
  transitionRedemption,
  type ManagedShop,
  type ShopItem,
} from "@/lib/supabase/circles-shop";
import { ShopItemDialog } from "./shop-item-dialog";
import { ShopCatalog } from "./shop-catalog";
import { ShopTiers } from "./shop-tiers";
import { ShopSettings } from "./shop-settings";
import { ShopRedemptions } from "./shop-redemptions";

export function RewardShopAdmin({
  organizationId,
  tab = "catalog",
  onTabChange,
}: {
  organizationId: string;
  tab?: string;
  onTabChange?: (tab: string) => void;
}) {
  const [localTab, setLocalTab] = useState(tab);
  const activeTab = onTabChange ? tab : localTab;
  const changeTab = onTabChange ?? setLocalTab;
  const client = useMemo(() => createClient(), []);
  const [data, setData] = useState<ManagedShop | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState<{ item: ShopItem | null } | null>(null);
  const generation = useRef(0);
  const load = useCallback(async () => {
    const attempt = ++generation.current;
    setLoading(true);
    try {
      const result = await loadManagedShop(client, organizationId, query);
      if (attempt === generation.current) {
        setData(result);
        setError("");
      }
    } catch (cause) {
      if (attempt === generation.current)
        setError(
          (cause as { message?: string }).message ||
            "Could not load the reward shop.",
        );
    } finally {
      if (attempt === generation.current) setLoading(false);
    }
  }, [client, organizationId, query]);
  useEffect(() => {
    const requestGeneration = generation;
    void load();
    return () => {
      requestGeneration.current++;
    };
  }, [load]);
  return (
    <RewardShopFrame
      enabled={data?.settings.enabled}
      loading={loading}
      onRefresh={() => void load()}
      onSettings={() => changeTab("settings")}
    >
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading reward shop…
        </p>
      )}
      {data && !error && (
        <>
          <Tabs value={activeTab} onValueChange={changeTab}>
            <TabsList aria-label="Reward shop management">
              <TabsTrigger value="catalog">Catalog</TabsTrigger>
              <TabsTrigger value="redemptions">Redemptions</TabsTrigger>
              <TabsTrigger value="settings">Shop settings</TabsTrigger>
            </TabsList>
            <TabsContent value="catalog">
              <ShopCatalog
                items={data.items}
                disabled={loading || !data.tiers.length}
                onCreate={() => setDialog({ item: null })}
                onEdit={item => setDialog({ item })}
              />
            </TabsContent>
            <TabsContent value="redemptions">
              <ShopRedemptions
                requests={data.redemptions}
                loading={loading}
                query={query}
                onSearch={setQuery}
                onUpdate={async (id, status, confirmed, note) => {
                  await transitionRedemption(
                    client,
                    organizationId,
                    id,
                    status,
                    confirmed,
                    note,
                  );
                  await load();
                  toast.success(
                    status === "redeemed"
                      ? "Handover recorded. Reward redeemed."
                      : status === "cancelled"
                        ? "Request cancelled and points refunded"
                        : "Reward is ready for pickup",
                  );
                }}
              />
            </TabsContent>
            <TabsContent value="settings" className="space-y-8">
              <ShopSettings
                key={JSON.stringify(data.settings)}
                settings={data.settings}
                onSave={async input => {
                  await saveShopSettings(client, organizationId, input);
                  await load();
                  toast.success("Shop settings saved");
                }}
              />
              <ShopTiers
                tiers={data.tiers}
                levels={data.levels}
                onSave={async (tier, id) => {
                  await saveShopTier(client, organizationId, tier, id);
                  await load();
                  toast.success("Reward tier saved");
                }}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
      {dialog && data && (
        <ShopItemDialog
          editing={dialog.item}
          tiers={data.tiers}
          onClose={() => setDialog(null)}
          onSave={async input => {
            await saveShopItem(client, organizationId, input, dialog.item);
            await load();
            toast.success("Shop reward saved");
          }}
        />
      )}
    </RewardShopFrame>
  );
}

export function RewardShopFrame({
  enabled,
  loading,
  onRefresh,
  onSettings,
  children,
}: {
  enabled?: boolean;
  loading: boolean;
  onRefresh: () => void;
  onSettings: () => void;
  children: ReactNode;
}) {
  return (
    <Card className="h-full gap-6">
      <CardHeader className="flex flex-col gap-4 p-4 pb-0 sm:flex-row sm:items-center sm:justify-between lg:p-5 lg:pb-0">
        <div className="flex items-center gap-4">
          <Gift
            className="size-9 shrink-0 text-[var(--accent-color)]"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold">Reward shop</h2>
            <CardDescription className="text-sm">
              A tiered catalog, spendable points, and confirmed physical
              handovers. Personal rewards remain private.
            </CardDescription>
          </div>
        </div>
        <Button
          className="shrink-0 self-start sm:self-center"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={onRefresh}
        >
          <RefreshCw aria-hidden="true" />
          Refresh shop
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 px-4 [&:last-child]:pb-4 lg:px-5 lg:[&:last-child]:pb-5">
        {enabled !== undefined && (
          <div className="relative isolate grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-4 overflow-hidden sm:grid-cols-[3rem_minmax(0,1fr)_auto] rounded-xl border border-[var(--accent-color-border)] bg-[var(--accent-color-soft)] p-5">
            <Store
              className="pointer-events-none absolute -bottom-5 right-36 -z-10 size-36 text-[var(--accent-color)] opacity-10"
              strokeWidth={1.25}
              aria-hidden="true"
            />
            <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-color-soft)] text-[var(--accent-color-strong)] dark:text-[var(--accent-color)]">
              <Store className="size-7" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">
                {enabled ? "The shop is open." : "The shop is closed."}
              </p>
              <p className="text-sm text-muted-foreground">
                {enabled
                  ? "Members can request eligible items with their points."
                  : "Prepare your catalog and point awards, then open it in Shop settings."}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="col-span-2 justify-self-start border-[var(--accent-color)] bg-background text-[var(--accent-color-strong)] dark:text-[var(--accent-color)] sm:col-span-1 sm:justify-self-end"
              onClick={onSettings}
            >
              {enabled ? "Shop settings" : "Open shop"}
            </Button>
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
