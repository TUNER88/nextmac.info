import React, { useMemo, useState } from "react";
import type { Chip, Mac } from "../lib/schemas";
import type { BuyersGuideVerdict } from "../lib/buyersGuide";
import { StatusBadge, statusBarColor } from "./StatusBadge";
import { useMarket } from "../lib/useMarket";
import { MARKETS, formatPrice, priceFor } from "../lib/markets";

export interface MacGuideItem {
  mac: Mac;
  chips: Chip[];
  verdict: BuyersGuideVerdict;
  categoryLabel: string;
}

const FILTERS: { id: string; label: string }[] = [
  { id: "all", label: "All Macs" },
  { id: "laptops", label: "Laptops" },
  { id: "desktops", label: "Desktops" },
  { id: "buy-now", label: "Buy Now" },
];

export default function BuyersGuideGrid({ items }: { items: MacGuideItem[] }) {
  const [filter, setFilter] = useState("all");
  const market = useMarket();

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (filter === "laptops") return item.mac.batteryHours !== null;
      if (filter === "desktops") return item.mac.batteryHours === null;
      if (filter === "buy-now") return item.verdict.status === "Buy Now";
      return true;
    });
  }, [items, filter]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                filter === f.id
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                  : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Showing {filtered.length} of {items.length} Mac lines
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(({ mac, chips, verdict, categoryLabel }) => {
          const maxRam = Math.max(...chips.flatMap((c) => c.ramOptionsGB));
          const maxBw = Math.max(...chips.map((c) => c.memoryBandwidthGBs));
          return (
            <a
              key={mac.slug}
              href={`/mac/${mac.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-xs hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                      {categoryLabel}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {mac.name}
                    </h2>
                  </div>
                  <StatusBadge status={verdict.status} />
                </div>

                <div className="mt-4 flex items-baseline justify-between text-sm">
                  <span className="text-zinc-500 dark:text-zinc-400">
                    From <strong className="text-zinc-900 dark:text-white font-semibold">{formatPrice(priceFor(mac, market), market)}</strong>
                    <span className="ml-1 text-xs">{MARKETS[market].taxNote}</span>
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    Released {mac.releaseDate}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
                    <span>
                      <strong className="text-zinc-800 dark:text-zinc-200">{verdict.daysSinceRelease}d</strong> since release
                    </span>
                    <span>Avg cycle: {verdict.averageCycleDays}d</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${statusBarColor(verdict.status)}`}
                      style={{ width: `${Math.max(4, verdict.cycleProgressPct)}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {chips.map((c) => (
                    <span
                      key={c.id}
                      className="px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
                    >
                      {c.name.replace("Apple ", "")}
                    </span>
                  ))}
                  <span className="px-2 py-0.5 rounded-md text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                    Up to {maxRam}GB · {maxBw} GB/s
                  </span>
                </div>

                {mac.rumorNote && (
                  <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {mac.rumorNote}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-medium text-blue-600 dark:text-blue-400">
                <span>Full specs &amp; release history</span>
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
