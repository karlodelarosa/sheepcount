"use client";
import Image from "next/image";
import { Pencil, Plus } from "lucide-react";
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
    <div className="space-y-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-semibold">Reward catalog</h3>
          <p className="text-sm text-muted-foreground">
            Choose what members can buy with their points. Each request reserves
            one item.
          </p>
        </div>
        <Button size="sm" disabled={disabled} onClick={onCreate}>
          <Plus aria-hidden="true" />
          Add reward
        </Button>
      </div>
      {items.length ? (
        <ul aria-label="Shop catalog" className="grid gap-4 xl:grid-cols-2">
          {items.map(item => (
            <li
              key={item.id}
              className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-3"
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
                  className="h-28 w-full rounded-lg object-cover sm:h-36 xl:h-28"
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <div className="flex min-w-0 flex-wrap items-center gap-3">
                  <h4 className="break-words text-base font-semibold">
                    {item.title}
                  </h4>
                  <Badge
                    variant="secondary"
                    className={
                      item.active && item.stock > 0
                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                        : "bg-muted text-foreground"
                    }
                  >
                    {item.active
                      ? item.stock
                        ? "Available"
                        : "Sold out"
                      : "Unpublished"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {item.price.toLocaleString()} points · {item.stock} available
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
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
                <Pencil aria-hidden="true" />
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
