"use client";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ShopItem } from "@/lib/supabase/circles-shop";
export function ShopCatalog({
  items,
  onEdit,
  onCreate,
  disabled,
}: {
  items: ShopItem[];
  onEdit: (item: ShopItem) => void;
  onCreate: () => void;
  disabled: boolean;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">Reward catalog</h3>
          <p className="text-sm text-muted-foreground">
            Choose what members can buy with their points. Each request reserves
            one item.
          </p>
        </div>
        <Button size="sm" disabled={disabled} onClick={onCreate}>
          Add reward
        </Button>
      </div>
      {items.length ? (
        <ul aria-label="Shop catalog" className="grid gap-4 sm:grid-cols-2">
          {items.map(item => (
            <li
              key={item.id}
              className="flex flex-col gap-3 rounded-lg border p-4"
            >
              {item.image_url && (
                <Image
                  width={640}
                  height={360}
                  unoptimized
                  src={item.image_url}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-36 w-full rounded-md object-cover"
                />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="break-words font-medium">{item.title}</h4>
                <Badge variant={item.active ? "secondary" : "outline"}>
                  {item.active
                    ? item.stock
                      ? "Available"
                      : "Sold out"
                    : "Unpublished"}
                </Badge>
              </div>
              <p className="text-sm">
                {item.price.toLocaleString()} points · {item.stock} available
              </p>
              <p className="text-xs text-muted-foreground">
                {item.tier_name} · Unlocks at level {item.minimum_level}
              </p>
              {item.description && (
                <p className="whitespace-pre-line break-words text-sm text-muted-foreground">
                  {item.description}
                </p>
              )}
              <Button
                className="mt-auto self-start"
                variant="outline"
                size="sm"
                disabled={disabled}
                aria-label={`Edit reward ${item.title}`}
                onClick={() => onEdit(item)}
              >
                Edit reward
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <p className="font-medium">Build your reward shop</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Start with a coffee, a journal, or another treat your church can
            provide.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            disabled={disabled}
            onClick={onCreate}
          >
            Add your first shop reward
          </Button>
        </div>
      )}
    </div>
  );
}
