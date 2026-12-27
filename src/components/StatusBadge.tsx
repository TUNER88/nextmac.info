import React from "react";
import type { BuyersGuideStatus } from "../lib/buyersGuide";

const STYLES: Record<BuyersGuideStatus, string> = {
  "Buy Now":
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-1 ring-inset ring-emerald-500/30",
  Neutral:
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-1 ring-inset ring-amber-500/30",
  Caution:
    "bg-orange-500/15 text-orange-700 dark:text-orange-300 ring-1 ring-inset ring-orange-500/30",
  "Don't Buy":
    "bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-1 ring-inset ring-rose-500/30",
};

const BAR_STYLES: Record<BuyersGuideStatus, string> = {
  "Buy Now": "bg-emerald-500",
  Neutral: "bg-amber-500",
  Caution: "bg-orange-500",
  "Don't Buy": "bg-rose-500",
};

export function StatusBadge({
  status,
  size = "sm",
}: {
  status: BuyersGuideStatus;
  size?: "sm" | "md";
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${
        size === "md" ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"
      } ${STYLES[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${BAR_STYLES[status]}`} />
      {status}
    </span>
  );
}

export function statusBarColor(status: BuyersGuideStatus): string {
  return BAR_STYLES[status];
}
