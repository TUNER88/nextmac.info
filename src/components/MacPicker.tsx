import React, { useEffect, useMemo, useState } from "react";
import type { Chip, Mac } from "../lib/schemas";
import {
  recommendMacs,
  type LocalAiInterest,
  type PickerInput,
  type Portability,
  type StorageNeed,
  type Workload,
} from "../lib/picker";
import { StatusBadge } from "./StatusBadge";
import { useMarket } from "../lib/useMarket";
import { MARKETS, formatPrice } from "../lib/markets";

interface Props {
  macs: Mac[];
  chips: Chip[];
  buildDateIso: string;
}

const WORKLOADS: { id: Workload; label: string; desc: string }[] = [
  { id: "everyday", label: "Everyday & Office", desc: "Web, docs, email, 4K streaming" },
  { id: "coding", label: "Software Dev", desc: "IDEs, Docker, builds, browsers" },
  { id: "photo-video", label: "Photo & Video", desc: "Lightroom, 4K/8K ProRes, Final Cut" },
  { id: "3d-pro", label: "3D & Heavy GPU", desc: "Blender, Cinema 4D, Unreal, CAD" },
  { id: "local-ai", label: "Local AI / LLMs", desc: "Ollama, MLX, large quantized models" },
];

const PORTABILITY: { id: Portability; label: string; desc: string }[] = [
  { id: "ultra-portable", label: "Ultra-portable", desc: "Lightest daily carry" },
  { id: "laptop", label: "Any Laptop", desc: "Power + portability" },
  { id: "desktop", label: "Desktop", desc: "Max value at a desk" },
];

const AI_LEVELS: { id: LocalAiInterest; label: string }[] = [
  { id: "none", label: "None / Cloud only" },
  { id: "casual", label: "Casual (7B–32B models)" },
  { id: "heavy", label: "Heavy (70B+ / MoE models)" },
];

const STORAGE_LEVELS: { id: StorageNeed; label: string }[] = [
  { id: "light", label: "Light (512GB)" },
  { id: "moderate", label: "Moderate (1TB)" },
  { id: "heavy", label: "Heavy (2TB+)" },
];

export default function MacPicker({ macs, chips, buildDateIso }: Props) {
  const market = useMarket();
  const marketInfo = MARKETS[market];
  const [input, setInput] = useState<PickerInput>({
    workload: "coding",
    portability: "laptop",
    externalMonitors: 2,
    budgetUSD: 2500,
    localAi: "casual",
    storage: "moderate",
  });

  useEffect(() => {
    setInput((prev) => ({
      ...prev,
      market,
      budgetUSD: Math.min(marketInfo.budgetMax, Math.max(marketInfo.budgetMin, marketInfo.defaultBudget)),
    }));
  }, [market, marketInfo.budgetMax, marketInfo.budgetMin, marketInfo.defaultBudget]);

  const chipsById = useMemo(() => new Map(chips.map((c) => [c.id, c])), [chips]);
  const recommendations = useMemo(
    () => recommendMacs({ ...input, market }, macs, chipsById, new Date(buildDateIso)),
    [input, market, macs, chipsById, buildDateIso]
  );

  const top = recommendations[0];
  const alternatives = recommendations.slice(1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-5 space-y-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6">
        <div>
          <label className="block text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            1. Primary Workload
          </label>
          <div className="grid grid-cols-1 gap-2">
            {WORKLOADS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, workload: w.id }))}
                className={`text-left min-h-11 px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                  input.workload === w.id
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                <div className="text-sm font-medium">{w.label}</div>
                <div
                  className={`text-xs ${
                    input.workload === w.id
                      ? "text-zinc-300 dark:text-zinc-600"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {w.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            2. Form Factor &amp; Portability
          </label>
          <div className="grid grid-cols-3 gap-2">
            {PORTABILITY.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, portability: p.id }))}
                className={`min-h-11 px-2.5 py-2 rounded-xl border text-center transition-colors cursor-pointer ${
                  input.portability === p.id
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                <div className="text-xs font-semibold">{p.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            3. External Monitors
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {([0, 1, 2, 3] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, externalMonitors: n }))}
                className={`min-h-11 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                  input.externalMonitors === n
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                {n === 3 ? "3+" : n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex justify-between text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            <label htmlFor="budget-range">4. Target Budget</label>
            <span>{formatPrice(input.budgetUSD, market)}</span>
          </div>
          <input
            id="budget-range"
            type="range"
            min={marketInfo.budgetMin}
            max={marketInfo.budgetMax}
            step={marketInfo.budgetStep}
            value={input.budgetUSD}
            onChange={(e) =>
              setInput((prev) => ({ ...prev, budgetUSD: Number(e.target.value) }))
            }
            className="w-full h-11 accent-zinc-900 dark:accent-white"
          />
          <div className="flex justify-between text-xs text-zinc-500 mt-1">
            <span>{formatPrice(marketInfo.budgetMin, market)}</span>
            <span>{formatPrice(Math.round((marketInfo.budgetMin + marketInfo.budgetMax) / 2), market)}</span>
            <span>{formatPrice(marketInfo.budgetMax, market)}</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            5. Local AI / LLM Usage
          </label>
          <div className="grid grid-cols-1 gap-1.5">
            {AI_LEVELS.map((ai) => (
              <button
                key={ai.id}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, localAi: ai.id }))}
                className={`text-left min-h-11 px-3 py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                  input.localAi === ai.id
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                {ai.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-zinc-900 dark:text-white mb-2">
            6. Internal Storage Needs
          </label>
          <div className="grid grid-cols-3 gap-2">
            {STORAGE_LEVELS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setInput((prev) => ({ ...prev, storage: s.id }))}
                className={`min-h-11 py-2 px-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                  input.storage === s.id
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 dark:border-zinc-800 hover:border-zinc-400"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-6">
        {top && (
          <div className="rounded-2xl border-2 border-zinc-900 dark:border-white bg-white dark:bg-zinc-900 p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Top Recommendation
                </span>
                <h2 className="mt-1 text-2xl font-bold text-zinc-900 dark:text-white">
                  {top.mac.name}
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Configured with <strong className="text-zinc-900 dark:text-white">{top.chip.name}</strong>
                </p>
              </div>
              <StatusBadge status={top.verdict.status} size="md" />
            </div>

            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 p-3">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Min RAM</div>
                <div className="text-lg font-bold mt-0.5">{top.minRamGB} GB</div>
              </div>
              <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 p-3 ring-1 ring-blue-500/20">
                <div className="text-xs text-blue-700 dark:text-blue-300">Recommended RAM</div>
                <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mt-0.5">
                  {top.recommendedRamGB} GB
                </div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 p-3">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Suggested SSD</div>
                <div className="text-lg font-bold mt-0.5">
                  {top.recommendedSsdGB >= 1000 ? `${top.recommendedSsdGB / 1000} TB` : `${top.recommendedSsdGB} GB`}
                </div>
              </div>
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 p-3">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">Est. Config</div>
                <div className="text-lg font-bold mt-0.5">~{formatPrice(top.estimatedPrice, market)}</div>
              </div>
            </div>

            {top.reasons.length > 0 && (
              <ul className="mt-5 space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300">
                {top.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                What not to overpay for
              </div>
              <p className="mt-1 text-sm text-amber-900 dark:text-amber-200">
                {top.dontOverpayNote}
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={`/mac/${top.mac.slug}`}
                className="px-4 py-2 rounded-full bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 text-sm font-medium hover:opacity-90"
              >
                View {top.mac.name} details →
              </a>
              <a
                href={`/ai?chip=${top.chip.id}&ram=${top.recommendedRamGB}`}
                className="px-4 py-2 rounded-full border border-zinc-300 dark:border-zinc-700 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                Test local LLMs on this config
              </a>
            </div>
          </div>
        )}

        {alternatives.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-3">
              Strong Alternatives
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {alternatives.map((alt) => (
                <a
                  key={`${alt.mac.slug}-${alt.chip.id}`}
                  href={`/mac/${alt.mac.slug}`}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 hover:border-zinc-400 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium text-zinc-500">
                      {alt.chip.name.replace("Apple ", "")}
                    </span>
                    <StatusBadge status={alt.verdict.status} />
                  </div>
                  <div className="font-semibold text-sm text-zinc-900 dark:text-white">
                    {alt.mac.name}
                  </div>
                  <div className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                    {alt.recommendedRamGB}GB RAM · ~{formatPrice(alt.estimatedPrice, market)}
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
