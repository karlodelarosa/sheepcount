import { useState } from "react";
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
