"use client";

import { Newsreader } from "next/font/google";
import Link from "next/link";
import { useTenant } from "@/app/providers/tenant-provider";
import { hasFeature } from "@/lib/subscription/entitlements";
import { useEntitlements } from "@/lib/subscription/use-entitlements";
import { cn } from "@/lib/utils";

/** The Circles app's display font. */
const newsreader = Newsreader({ subsets: ["latin"], weight: "500" });

function CirclesLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="165 135 932 932"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M508 315h551L771 870H515l175-366H380z" />
      <path d="m368 574 251-33-166 357-277 73z" />
      <path d="M931 269C850 200 745 160 640 160 385 160 176 365 176 605c0 60 14 120 42 173-13-38-19-78-19-118 0-260 216-475 473-475 93 0 183 30 259 84Z" />
      <path d="M1051 471c23 51 34 104 34 159 0 230-190 413-430 413-95 0-185-33-258-96 63 43 138 67 218 67 255 0 451-204 451-431 0-38-5-75-15-112Z" />
    </svg>
  );
}

/** Uses the Circles palette, not the accent color, so it reads as its own app. */
export function CirclesButton() {
  const { tenant } = useTenant();
  const { entitlements } = useEntitlements();

  if (
    tenant?.profile.role !== "admin" ||
    tenant.tenant.status !== "active" ||
    !hasFeature(entitlements, "circles_access")
  ) {
    return null;
  }

  return (
    <Link
      href="/circles"
      aria-label="Manage Circles accounts"
      className={cn(
        newsreader.className,
        "mr-1 inline-flex h-8 items-center gap-1.5 rounded-full border px-1.5 text-base leading-none transition-colors sm:pl-2 sm:pr-3",
        "border-[#DDD7CA] bg-[#F3EFE5] text-[#596047] hover:bg-[#DDD7CA]",
        "dark:border-[#AAB09B]/40 dark:bg-[#596047] dark:text-[#FCFAF5] dark:hover:bg-[#6A7255]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#596047] focus-visible:ring-offset-1 dark:focus-visible:ring-[#AAB09B]",
      )}
    >
      <CirclesLogo className="size-5 shrink-0" />
      <span className="hidden sm:inline">Circles</span>
    </Link>
  );
}
