import React, { useEffect, useMemo, useState } from "react";
import type { Chip, LLM, Mac, Quantization } from "../lib/schemas";
import { useMarket } from "../lib/useMarket";
import { MARKETS, formatPrice, priceFor } from "../lib/markets";
import {
  bestQuantizationForMac,
  calculateOsHeadroomGB,
  evaluateLlmFit,
} from "../lib/llmCalc";

interface Props {
  chips: Chip[];
  macs: Mac[];
  llms: LLM[];
}

const QUANTS: Quantization[] = ["Q4_K_M", "Q8_0", "FP16"];

export default function LlmCalculator({ chips, macs, llms }: Props) {
  const market = useMarket();
  const appleChips = useMemo(
    () => {
      const used = new Set(macs.flatMap((m) => m.chipIds));
      return chips.filter((c) => c.family !== "Intel" && used.has(c.id));
    },
    [chips, macs]
  );

  const [mode, setMode] = useState<"by-mac" | "by-model">("by-mac");
  const [chipId, setChipId] = useState<string>("m5-max");
  const [ramGB, setRamGB] = useState<number>(64);
  const [llmId, setLlmId] = useState<string>("qwen4-35b-a3b");
  const [quant, setQuant] = useState<Quantization>("Q4_K_M");

  // Support deep links like /ai?chip=m5-pro&ram=48
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qChip = params.get("chip");
    const qRam = params.get("ram");
    if (qChip && appleChips.some((c) => c.id === qChip)) {
      setChipId(qChip);
      const found = appleChips.find((c) => c.id === qChip)!;
      const parsedRam = qRam ? Number(qRam) : found.ramOptionsGB[0];
      setRamGB(
        found.ramOptionsGB.includes(parsedRam) ? parsedRam : found.ramOptionsGB[0]
      );
    }
  }, [appleChips]);

  const selectedChip = useMemo(
    () => appleChips.find((c) => c.id === chipId) ?? appleChips[0],
    [appleChips, chipId]
  );

  const handleChipChange = (nextId: string) => {
    setChipId(nextId);
    const nextChip = appleChips.find((c) => c.id === nextId);
    if (nextChip && !nextChip.ramOptionsGB.includes(ramGB)) {
      setRamGB(nextChip.ramOptionsGB[Math.min(1, nextChip.ramOptionsGB.length - 1)]);
    }
  };

  const osHeadroom = calculateOsHeadroomGB(ramGB);
  const usableRam = Math.max(0, Math.round((ramGB - osHeadroom) * 10) / 10);

  const macResults = useMemo(() => {
    return llms
      .map((llm) => {
        const best = bestQuantizationForMac(selectedChip, ramGB, llm);
        const q4 = evaluateLlmFit(selectedChip, ramGB, llm, "Q4_K_M");
        return { llm, best, q4 };
      })
      .sort((a, b) => {
        if (a.best && !b.best) return -1;
        if (!a.best && b.best) return 1;
        return b.llm.paramsB - a.llm.paramsB;
      });
  }, [llms, selectedChip, ramGB]);

  const selectedLlm = useMemo(
    () => llms.find((l) => l.id === llmId) ?? llms[0],
    [llms, llmId]
  );

  const currentMacs = useMemo(
    () => macs.filter((m) => m.current && !(m.rumorNote && /discontinued/i.test(m.rumorNote))),
    [macs]
  );

  const modelConfigs = useMemo(() => {
    const chipsById = new Map(chips.map((c) => [c.id, c]));
    const rows: {
      mac: Mac;
      chip: Chip;
      ram: number;
      fit: ReturnType<typeof evaluateLlmFit>;
    }[] = [];

    for (const mac of currentMacs) {
      for (const cid of mac.chipIds) {
        const chip = chipsById.get(cid);
        if (!chip) continue;
        // Find minimum RAM option that fits for this Mac + Chip
        for (const r of chip.ramOptionsGB) {
          const fit = evaluateLlmFit(chip, r, selectedLlm, quant);
          if (fit.fits) {
            rows.push({ mac, chip, ram: r, fit });
            break;
          }
        }
      }
    }

    return rows.sort((a, b) => b.fit.estimatedTokPerSec - a.fit.estimatedTokPerSec);
  }, [currentMacs, chips, selectedLlm, quant]);

  const compatibleCount = macResults.filter((r) => r.best !== null).length;

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => setMode("by-mac")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
            mode === "by-mac"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          Mode A: Pick a Mac
        </button>
        <button
          type="button"
          onClick={() => setMode("by-model")}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
            mode === "by-model"
              ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          }`}
        >
          Mode B: Pick a Model
        </button>
      </div>

      {mode === "by-mac" ? (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label htmlFor="chip-select" className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Apple Silicon Chip
              </label>
              <select
                id="chip-select"
                value={selectedChip.id}
                onChange={(e) => handleChipChange(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
              >
                {appleChips.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.memoryBandwidthGBs} GB/s)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Unified Memory
              </label>
              <div className="flex flex-wrap gap-2">
                {selectedChip.ramOptionsGB.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRamGB(r)}
                    className={`px-3.5 py-2 rounded-xl border text-sm font-semibold transition-colors cursor-pointer ${
                      ramGB === r
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                        : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {r} GB
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/70 p-4 flex flex-col justify-center">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">
                Usable for LLM (after {osHeadroom}GB macOS headroom)
              </div>
              <div className="text-2xl font-bold text-zinc-900 dark:text-white mt-0.5">
                {usableRam} GB
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                {selectedChip.memoryBandwidthGBs} GB/s bandwidth · {compatibleCount}/{llms.length} models fit
              </div>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {macResults.map(({ llm, best, q4 }) => (
              <article
                key={llm.id}
                className={"rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 " + (best ? "" : "opacity-60")}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-zinc-900 dark:text-white">{llm.name}</div>
                    <div className="text-xs text-zinc-500">{llm.family} · {llm.paramsB}B{llm.isMoE ? " · MoE " + llm.activeParamsB + "B active" : ""}</div>
                  </div>
                  <div className="text-right shrink-0">
                    {best ? (
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400">~{best.fit.estimatedTokPerSec} tok/s</div>
                    ) : (
                      <div className="text-sm text-zinc-500">—</div>
                    )}
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <dt className="text-xs text-zinc-500">Best quant</dt>
                    <dd className="font-medium">{best ? best.quant + " (" + best.fit.comfort + ")" : "Too large"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-zinc-500">RAM needed</dt>
                    <dd className="font-mono">{best ? best.fit.totalRequiredGB + " GB" : q4.totalRequiredGB + " GB (Q4)"}</dd>
                  </div>
                </dl>
                <code className="mt-3 inline-block max-w-full break-all text-xs px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                  ollama run {llm.ollamaTag}
                </code>
              </article>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 bg-zinc-50/70 dark:bg-zinc-900">
                <tr>
                  <th className="py-3.5 px-4">Model</th>
                  <th className="py-3.5 px-4">Params</th>
                  <th className="py-3.5 px-4">Best Quant</th>
                  <th className="py-3.5 px-4">RAM Needed</th>
                  <th className="py-3.5 px-4">Est. Speed</th>
                  <th className="py-3.5 px-4">Ollama Command</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {macResults.map(({ llm, best, q4 }) => (
                  <tr
                    key={llm.id}
                    className={best ? "" : "opacity-50 bg-zinc-50/50 dark:bg-zinc-950/40"}
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-zinc-900 dark:text-white">{llm.name}</div>
                      <div className="text-xs text-zinc-500">{llm.family}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-medium">{llm.paramsB}B</span>
                      {llm.isMoE && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-700 dark:text-violet-300 font-medium">
                          MoE {llm.activeParamsB}B active
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {best ? (
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            best.fit.comfort === "comfortable"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {best.quant} ({best.fit.comfort})
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-700 dark:text-rose-300">
                          Too large
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono">
                      {best ? `${best.fit.totalRequiredGB} GB` : `${q4.totalRequiredGB} GB (Q4)`}
                    </td>
                    <td className="py-3.5 px-4 font-semibold">
                      {best ? (
                        <span className="text-emerald-700 dark:text-emerald-400">
                          ~{best.fit.estimatedTokPerSec} tok/s
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <code className="text-xs px-2 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                        ollama run {llm.ollamaTag}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="llm-select" className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Select Local LLM
              </label>
              <select
                id="llm-select"
                value={selectedLlm.id}
                onChange={(e) => setLlmId(e.target.value)}
                className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
              >
                {llms.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.paramsB}B{l.isMoE ? `, ${l.activeParamsB}B active MoE` : ""})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                Quantization
              </label>
              <div className="grid grid-cols-3 gap-2">
                {QUANTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuant(q)}
                    className={`py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      quant === q
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                        : "border-zinc-200 dark:border-zinc-700 hover:border-zinc-400"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Needs ~{(selectedLlm.quantizations[quant] + selectedLlm.contextOverheadGB).toFixed(1)} GB usable RAM
              </p>
            </div>
          </div>

          {modelConfigs.length === 0 ? (
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/20 p-6 text-sm text-rose-800 dark:text-rose-200">
              No current single-node Mac can fit <strong>{selectedLlm.name}</strong> at <strong>{quant}</strong>. Try switching to <strong>Q4_K_M</strong> or clustering two Mac Studios with M5 Ultra.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {modelConfigs.map(({ mac, chip, ram, fit }) => (
                <a
                  key={`${mac.slug}-${chip.id}`}
                  href={`/mac/${mac.slug}`}
                  className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 hover:border-zinc-400 transition-colors flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-medium text-zinc-500">{chip.name}</div>
                    <div className="font-semibold text-zinc-900 dark:text-white mt-0.5">{mac.name}</div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      From {formatPrice(priceFor(mac, market), market)} · {MARKETS[market].taxNote}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-medium">
                        Min {ram} GB RAM
                      </span>
                      <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400">
                        {chip.memoryBandwidthGBs} GB/s
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          fit.comfort === "comfortable"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {fit.comfort}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      ~{fit.estimatedTokPerSec}
                    </div>
                    <div className="text-xs text-zinc-500">tok/s</div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Speed formula: <code>memoryBandwidthGBs × 0.75 / activeModelSizeGB</code> (accounts for ~75% real-world memory bandwidth utilization during decode; MoE models stream only active expert weights per token).
      </p>
    </div>
  );
}
