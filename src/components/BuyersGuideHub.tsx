import React, { useMemo, useState } from "react";
import type { Chip } from "../lib/schemas";
import type { BuyersGuideVerdict } from "../lib/buyersGuide";
import { StatusBadge, statusBarColor } from "./StatusBadge";
import { useMarket } from "../lib/useMarket";
import { MARKETS, formatPrice, priceFor } from "../lib/markets";
import BuyersGuideGrid, { type MacGuideItem } from "./BuyersGuideGrid";

export interface MobileGuideItem {
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  family: "ipad" | "iphone";
  releaseDate: string;
  prices: { US: number; DE: number; UK: number; CA: number; AU: number; JP: number };
  basePriceUSD: number;
  rumorNote?: string;
  display: string;
  ramGB: number;
  chips: Chip[];
  verdict: BuyersGuideVerdict;
}

type Family = "all" | "mac" | "ipad" | "iphone";

const FAMILIES: { id: Family; label: string }[] = [
  { id: "all", label: "All" },
  { id: "mac", label: "Mac" },
  { id: "ipad", label: "iPad" },
  { id: "iphone", label: "iPhone" },
];

const IPAD_FILTERS = [
  { id: "all", label: "All iPads" },
  { id: "ipad-pro", label: "iPad Pro" },
  { id: "ipad-air", label: "iPad Air" },
  { id: "ipad-mini", label: "iPad mini" },
  { id: "ipad", label: "iPad" },
  { id: "buy-now", label: "Buy Now" },
];

const IPHONE_FILTERS = [
  { id: "all", label: "All iPhones" },
  { id: "pro", label: "Pro" },
  { id: "air", label: "Air" },
  { id: "standard", label: "Standard" },
  { id: "foldable", label: "Duo" },
  { id: "buy-now", label: "Buy Now" },
];

function MobileCards({ items }: { items: MobileGuideItem[] }) {
  const market = useMarket();
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {items.map((item) => (
        <a
          key={item.family + item.slug}
          href={`/${item.family}/${item.slug}`}
          className="group flex flex-col justify-between rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 hover:border-zinc-400 dark:hover:border-zinc-600 transition-all shadow-xs hover:shadow-md"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  {item.categoryLabel}
                </p>
                <h2 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  {item.name}
                </h2>
              </div>
              <StatusBadge status={item.verdict.status} />
            </div>
            <div className="mt-4 flex items-baseline justify-between text-sm gap-3">
              <span className="text-zinc-500 dark:text-zinc-400">
                From <strong className="text-zinc-900 dark:text-white font-semibold">{formatPrice(priceFor(item, market), market)}</strong>
                <span className="ml-1 text-xs">{MARKETS[market].taxNote}</span>
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">Released {item.releaseDate}</span>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
                <span>
                  <strong className="text-zinc-800 dark:text-zinc-200">{item.verdict.daysSinceRelease}d</strong> since release
                </span>
                <span>Avg cycle: {item.verdict.averageCycleDays}d</span>
              </div>
              <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${statusBarColor(item.verdict.status)}`}
                  style={{ width: `${Math.max(4, item.verdict.cycleProgressPct)}%` }}
                />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {item.chips.map((c) => (
                <span key={c.id} className="px-2 py-0.5 rounded-md text-xs font-medium bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  {c.name.replace("Apple ", "")}
                </span>
              ))}
              <span className="px-2 py-0.5 rounded-md text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                {item.ramGB}GB · {item.display}
              </span>
            </div>
            {item.rumorNote && (
              <p className="mt-3 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{item.rumorNote}</p>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs font-medium text-blue-600 dark:text-blue-400">
            <span>Full specs &amp; release history</span>
            <span className="group-hover:translate-x-0.5 transition-transform">→</span>
          </div>
        </a>
      ))}
    </div>
  );
}

export default function BuyersGuideHub({
  macItems,
  ipadItems,
  iphoneItems,
}: {
  macItems: MacGuideItem[];
  ipadItems: MobileGuideItem[];
  iphoneItems: MobileGuideItem[];
}) {
  const [family, setFamily] = useState<Family>("all");
  const [sub, setSub] = useState("all");

  const mobile = useMemo(() => {
    const source = family === "ipad" ? ipadItems : family === "iphone" ? iphoneItems : [];
    return source.filter((item) => {
      if (sub === "buy-now") return item.verdict.status === "Buy Now";
      if (sub === "all") return true;
      return item.category === sub;
    });
  }, [family, sub, ipadItems, iphoneItems]);

  const allMobile = [...ipadItems, ...iphoneItems];

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Device family">
        {FAMILIES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={family === f.id}
            onClick={() => {
              setFamily(f.id);
              setSub("all");
            }}
            className={`min-h-11 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
              family === f.id
                ? "bg-blue-600 text-white"
                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {family === "mac" && <BuyersGuideGrid items={macItems} />}

      {(family === "ipad" || family === "iphone") && (
        <div>
          <div className="flex flex-wrap gap-2 mb-6">
            {(family === "ipad" ? IPAD_FILTERS : IPHONE_FILTERS).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSub(f.id)}
                className={`min-h-11 px-3.5 py-2 rounded-full text-sm font-medium transition-colors cursor-pointer ${
                  sub === f.id
                    ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                    : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <MobileCards items={mobile} />
        </div>
      )}

      {family === "all" && (
        <div className="space-y-10">
          <section>
            <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-white">Mac</h2>
            <BuyersGuideGrid items={macItems} />
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-white">iPad</h2>
            <MobileCards items={ipadItems} />
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-4 text-zinc-900 dark:text-white">iPhone</h2>
            <MobileCards items={iphoneItems} />
          </section>
          <p className="sr-only">{allMobile.length} iPad and iPhone models</p>
        </div>
      )}
    </div>
  );
}
