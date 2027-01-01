"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Gift, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
}: {
  organizationId: string;
}) {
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
    <Card>
      <CardHeader className="gap-3">
        <div className="space-y-2">
          <CardTitle className="flex items-center gap-2">
            <Gift className="size-5" aria-hidden="true" />
            Reward shop
          </CardTitle>
          <CardDescription>
            A tiered catalog, spendable points, and confirmed physical
            handovers. Personal rewards remain private.
          </CardDescription>
        </div>
        <Button
          className="self-start"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void load()}
        >
          <RefreshCw aria-hidden="true" />
          Refresh shop
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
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
            <p className="rounded-lg bg-muted p-3 text-sm">
              {data.settings.enabled
                ? "The shop is open. Members can request eligible items with their points."
                : "The shop is closed. Prepare your catalog and point awards, then open it in Shop settings."}
            </p>
            <Tabs defaultValue="catalog">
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
      </CardContent>
    </Card>
  );
}
