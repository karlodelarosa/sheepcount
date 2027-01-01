import { useState } from "react";
import { RewardsLayout } from "@/app/(protected)/circles/_components/rewards-layout";
import { RewardShopFrame } from "@/app/(protected)/circles/_components/reward-shop-admin";
import { ShopSettings } from "@/app/(protected)/circles/_components/shop-settings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, within } from "storybook/test";
import { ShopCatalog } from "@/app/(protected)/circles/_components/shop-catalog";
import { ShopItemDialog } from "@/app/(protected)/circles/_components/shop-item-dialog";
import { ShopRedemptions } from "@/app/(protected)/circles/_components/shop-redemptions";
import type { Redemption, ShopItem } from "@/lib/supabase/circles-shop";
const tiers = [
  { id: "one", name: "Everyday", minimum_level: 1 },
  { id: "three", name: "Growth", minimum_level: 3 },
];
const initial: Redemption = {
  id: "request",
  code: "R-TEST12345678",
  item_id: "coffee",
  title: "Coffee drink",
  description: "Pickup after service.",
  image_url: "",
  tier_name: "Everyday",
  price: 100,
  status: "requested",
  requested_at: "2027-01-01T04:00:00Z",
  ready_at: null,
  redeemed_at: null,
  cancelled_at: null,
  cancellation_note: "",
  member_name: "Mara Santos",
};
function Demo() {
  const [items, setItems] = useState<ShopItem[]>([]);
  const [dialog, setDialog] = useState<{ item: ShopItem | null } | null>(null);
  const [request, setRequest] = useState(initial);
  return (
    <div className="mx-auto max-w-5xl space-y-10 p-4">
      <ShopCatalog
        items={items}
        disabled={false}
        onCreate={() => setDialog({ item: null })}
        onEdit={item => setDialog({ item })}
      />
      {dialog && (
        <ShopItemDialog
          tiers={tiers}
          editing={dialog.item}
          onClose={() => setDialog(null)}
          onSave={async input => {
            const tier = tiers.find(entry => entry.id === input.tier_id)!;
            const item = {
              ...input,
              id: dialog.item?.id ?? crypto.randomUUID(),
              tier_name: tier.name,
              minimum_level: tier.minimum_level,
              version: (dialog.item?.version ?? 0) + 1,
            };
            setItems(previous =>
              dialog.item
                ? previous.map(entry => (entry.id === item.id ? item : entry))
                : [...previous, item],
            );
          }}
        />
      )}
      <ShopRedemptions
        requests={[request]}
        loading={false}
        query=""
        onSearch={() => {}}
        onUpdate={async (_id, status, confirmed, note) => {
          if (status === "redeemed" && !confirmed)
            throw new Error("Handover confirmation required");
          setRequest(previous => ({
            ...previous,
            status,
            cancellation_note: note,
            redeemed_at:
              status === "redeemed" ? new Date().toISOString() : null,
            redeemed_by_name: status === "redeemed" ? "Karlo" : "",
          }));
        }}
      />
    </div>
  );
}
const meta = {
  title: "Circles/Reward shop",
  component: Demo,
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const CatalogAndHandover: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByRole("button", { name: "Add reward" }));
    await userEvent.type(body.getByLabelText("Reward name"), "Journal");
    await userEvent.selectOptions(body.getByLabelText("Reward tier"), "three");
    await userEvent.clear(body.getByLabelText("Point price"));
    await userEvent.type(body.getByLabelText("Point price"), "300");
    await userEvent.clear(body.getByLabelText("Available stock"));
    await userEvent.type(body.getByLabelText("Available stock"), "5");
    await userEvent.click(body.getByLabelText("Visible in the reward shop"));
    await userEvent.click(body.getByRole("button", { name: "Save reward" }));
    await expect(
      canvas.getByRole("heading", { name: "Journal" }),
    ).toBeVisible();
    await expect(canvas.getByText("300 points · 5 available")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Mark ready" }));
    await userEvent.click(
      body.getByRole("dialog").querySelector('button[type="submit"]')!,
    );
    await expect(
      canvas.getByRole("button", { name: "Confirm handover" }),
    ).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "Confirm handover" }),
    );
    await expect(
      body.getByRole("button", { name: "Mark Redeemed" }),
    ).toBeDisabled();
    await userEvent.click(
      body.getByLabelText("I have handed this item to the member."),
    );
    await userEvent.click(body.getByRole("button", { name: "Mark Redeemed" }));
    await userEvent.selectOptions(
      canvas.getByLabelText("Redemption status"),
      "all",
    );
    await expect(canvas.getByText("Redeemed · 100 points")).toBeVisible();
  },
};

function LayoutDemo() {
  const [section, setSection] = useState("shop");
  const [tab, setTab] = useState("catalog");
  const sampleItems: ShopItem[] = [
    {
      id: "coffee",
      title: "1 Coffee drink",
      description: "Coffee of your choice from Church Coffee shop.",
      image_url:
        "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=1000&auto=format&fit=crop",
      tier_id: "one",
      tier_name: "Everyday",
      minimum_level: 1,
      price: 100,
      stock: 5,
      active: true,
      version: 1,
    },
    {
      id: "journal",
      title: "1 Journal",
      description: "Journal for your daily notes.",
      image_url:
        "https://images.unsplash.com/photo-1517842645767-c639042777db?w=1000&auto=format&fit=crop",
      tier_id: "one",
      tier_name: "Everyday",
      minimum_level: 1,
      price: 100,
      stock: 5,
      active: false,
      version: 1,
    },
  ];
  return (
    <div className="p-4 sm:p-8">
      <RewardsLayout
        section={section}
        onSectionChange={setSection}
        shopTab={tab}
        onShopTabChange={setTab}
        personal={
          <div className="rounded-xl border p-6">
            Personal rewards &amp; milestones
          </div>
        }
        shop={
          <RewardShopFrame
            enabled={false}
            loading={false}
            onRefresh={() => {}}
            onSettings={() => setTab("settings")}
          >
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Reward shop management">
                <TabsTrigger value="catalog">Catalog</TabsTrigger>
                <TabsTrigger value="redemptions">Redemptions</TabsTrigger>
                <TabsTrigger value="settings">Shop settings</TabsTrigger>
              </TabsList>
              <TabsContent value="catalog">
                <ShopCatalog
                  items={sampleItems}
                  disabled={false}
                  onCreate={() => {}}
                  onEdit={() => {}}
                />
              </TabsContent>
              <TabsContent value="redemptions">
                <ShopRedemptions
                  requests={[]}
                  loading={false}
                  query=""
                  onSearch={() => {}}
                  onUpdate={async () => {}}
                />
              </TabsContent>
              <TabsContent value="settings">
                <ShopSettings
                  settings={{
                    enabled: false,
                    membership_required_earn: true,
                    membership_required_spend: true,
                    rates: {
                      gathering: 10,
                      reflection: 10,
                      highlight: 5,
                      post: 5,
                      challenge: 20,
                    },
                  }}
                  onSave={async () => {}}
                />
              </TabsContent>
            </Tabs>
          </RewardShopFrame>
        }
      />
    </div>
  );
}

export const RewardsManagementLayout: Story = {
  render: () => <LayoutDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole("heading", { name: "Reward catalog" }),
    ).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Open shop" }));
    await expect(
      await canvas.findByRole("checkbox", { name: "Open the reward shop" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("tab", { name: "Shop settings" }),
    ).toHaveAttribute("aria-selected", "true");
    await userEvent.click(
      canvas.getByRole("tab", { name: "Personal rewards & milestones" }),
    );
    await userEvent.click(canvas.getByRole("button", { name: "Redemptions" }));
    await expect(
      canvas.getByRole("tab", { name: /^Reward shop$/ }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      canvas.getByRole("tab", { name: "Redemptions" }),
    ).toHaveAttribute("aria-selected", "true");
    await userEvent.click(canvas.getByRole("button", { name: "Catalog" }));
    await expect(
      canvas.getByRole("heading", { name: "Reward catalog" }),
    ).toBeVisible();
  },
};
