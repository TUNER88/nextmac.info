import React, { useEffect, useMemo, useState } from "react";
import type { Chip, Mac, MacOSVersion } from "../lib/schemas";
import { useMarket } from "../lib/useMarket";
import { formatPrice, priceFor } from "../lib/markets";

interface Props {
  macs: Mac[];
  chips: Chip[];
  macosVersions: MacOSVersion[];
}

function isIntel(mac: Mac): boolean {
  return mac.chipIds.some((id) => id.startsWith("intel"));
}

function byNewest(a: Mac, b: Mac): number {
  return b.releaseDate.localeCompare(a.releaseDate) || a.name.localeCompare(b.name);
}

export default function UpgradeCompare({ macs, chips, macosVersions }: Props) {
  const market = useMarket();
  const chipsById = useMemo(() => new Map(chips.map((c) => [c.id, c])), [chips]);
  const macosByVersion = useMemo(
    () => new Map(macosVersions.map((v) => [v.version, v])),
    [macosVersions]
  );

  const olderMacs = useMemo(
    () => macs.filter((m) => !m.current).sort(byNewest),
    [macs]
  );
  const olderSiliconLaptops = olderMacs.filter((m) => !isIntel(m) && m.batteryHours !== null);
  const olderSiliconDesktops = olderMacs.filter((m) => !isIntel(m) && m.batteryHours === null);
  const intelMacs = olderMacs.filter((m) => isIntel(m));
  const currentMacs = useMemo(
    () => macs.filter((m) => m.current && !(m.rumorNote && /discontinued/i.test(m.rumorNote))),
    [macs]
  );

  const [fromSlug, setFromSlug] = useState<string>("macbook-pro-16-m1-2021");
  const [toSlug, setToSlug] = useState<string>("macbook-pro-14");
  const [toChipId, setToChipId] = useState<string>("m5-pro");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = params.get("target");
    if (target && currentMacs.some((m) => m.slug === target)) {
      setToSlug(target);
      const found = currentMacs.find((m) => m.slug === target)!;
      setToChipId(found.chipIds[0]);
    }
  }, [currentMacs]);

  const fromMac = macs.find((m) => m.slug === fromSlug) ?? olderMacs[0];
  const fromChip = chipsById.get(fromMac.chipIds[0])!;

  const toMac = currentMacs.find((m) => m.slug === toSlug) ?? currentMacs[0];
  const toChip = chipsById.get(toChipId) ?? chipsById.get(toMac.chipIds[0])!;

  const handleToMacChange = (slug: string) => {
    setToSlug(slug);
    const found = currentMacs.find((m) => m.slug === slug);
    if (found) setToChipId(found.chipIds[0]);
  };

  const metrics = [
    {
      label: "Single-Core CPU (Geekbench 6)",
      from: fromChip.geekbenchSingle,
      to: toChip.geekbenchSingle,
      unit: "pts",
    },
    {
      label: "Multi-Core CPU (Geekbench 6)",
      from: fromChip.geekbenchMulti,
      to: toChip.geekbenchMulti,
      unit: "pts",
    },
    {
      label: "GPU Metal (Geekbench 6)",
      from: fromChip.geekbenchMetal,
      to: toChip.geekbenchMetal,
      unit: "pts",
    },
    {
      label: "Memory Bandwidth",
      from: fromChip.memoryBandwidthGBs,
      to: toChip.memoryBandwidthGBs,
      unit: "GB/s",
    },
  ];

  const osLabel = (v: string) => {
    const found = macosByVersion.get(v);
    return found ? `macOS ${found.version} ${found.codename}` : `macOS ${v}`;
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5">
          <label htmlFor="from-mac" className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
            Your Current Mac
          </label>
          <select
            id="from-mac"
            value={fromMac.slug}
            onChange={(e) => setFromSlug(e.target.value)}
            className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
          >
            <optgroup label="Current lineup">
              {[...currentMacs].sort(byNewest).map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Earlier Apple Silicon laptops">
              {olderSiliconLaptops.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Earlier Apple Silicon desktops">
              {olderSiliconDesktops.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Intel Macs">
              {intelMacs.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </optgroup>
          </select>
          <p className="mt-2 text-xs text-zinc-500">
            Chip: <strong>{fromChip.name}</strong> · Released {fromMac.releaseDate}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-zinc-900 dark:border-white bg-white dark:bg-zinc-900 p-5">
          <label htmlFor="to-mac" className="block text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
            Upgrade Target
          </label>
          <select
            id="to-mac"
            value={toMac.slug}
            onChange={(e) => handleToMacChange(e.target.value)}
            className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
          >
            {currentMacs.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.name} (from {formatPrice(priceFor(m, market), market)})
              </option>
            ))}
          </select>

          {toMac.chipIds.length > 1 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {toMac.chipIds.map((cid) => {
                const c = chipsById.get(cid);
                if (!c) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setToChipId(cid)}
                    className={`min-h-11 px-3 py-2 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                      toChip.id === cid
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                        : "border-zinc-300 dark:border-zinc-700"
                    }`}
                  >
                    {c.name.replace("Apple ", "")}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 space-y-5">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
          Performance Multipliers
        </h2>
        {metrics.map((m) => {
          const mult = m.to / m.from;
          const maxVal = Math.max(m.from, m.to);
          const fromPct = Math.max(6, Math.round((m.from / maxVal) * 100));
          const toPct = Math.max(6, Math.round((m.to / maxVal) * 100));
          return (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">{m.label}</span>
                <span
                  className={`font-bold ${
                    mult >= 1.2
                      ? "text-emerald-600 dark:text-emerald-400"
                      : mult < 0.95
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {mult.toFixed(2)}×
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="w-16 sm:w-20 shrink-0 text-xs text-zinc-500 truncate">Current</span>
                  <div className="flex-1 min-w-0 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-zinc-400 dark:bg-zinc-600" style={{ width: `${fromPct}%` }} />
                  </div>
                  <span className="w-[4.75rem] sm:w-24 shrink-0 text-right text-xs font-mono text-zinc-500">
                    {m.from.toLocaleString()} {m.unit}
                  </span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="w-16 sm:w-20 shrink-0 text-xs font-medium text-zinc-900 dark:text-white truncate">Upgrade</span>
                  <div className="flex-1 min-w-0 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-600 dark:bg-blue-400" style={{ width: `${toPct}%` }} />
                  </div>
                  <span className="w-[4.75rem] sm:w-24 shrink-0 text-right text-xs font-mono font-semibold text-zinc-900 dark:text-white">
                    {m.to.toLocaleString()} {m.unit}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 space-y-3 text-sm">
          <h3 className="font-semibold text-zinc-900 dark:text-white">
            Hardware &amp; Connectivity
          </h3>
          <div className="flex justify-between py-2 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">Starting price</span>
            <span className="font-medium">
              {formatPrice(priceFor(fromMac, market), market)} →{" "}
              <strong className="text-zinc-900 dark:text-white">
                {formatPrice(priceFor(toMac, market), market)}
              </strong>
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">Battery Life</span>
            <span className="font-medium">
              {fromMac.batteryHours ? `${fromMac.batteryHours}h` : "Desktop"} →{" "}
              <strong className="text-zinc-900 dark:text-white">
                {toMac.batteryHours ? `${toMac.batteryHours}h` : "Desktop"}
              </strong>
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">External Displays</span>
            <span className="font-medium">
              {fromChip.maxExternalDisplays} →{" "}
              <strong className="text-zinc-900 dark:text-white">{toChip.maxExternalDisplays}</strong>
            </span>
          </div>
          <div className="flex justify-between py-2 border-b border-zinc-100 dark:border-zinc-800">
            <span className="text-zinc-500">Max Unified Memory</span>
            <span className="font-medium">
              {Math.max(...fromChip.ramOptionsGB)} GB →{" "}
              <strong className="text-zinc-900 dark:text-white">
                {Math.max(...toChip.ramOptionsGB)} GB
              </strong>
            </span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-zinc-500">Latest macOS</span>
            <span className="font-medium">
              {osLabel(fromMac.maxMacOS)} →{" "}
              <strong className="text-zinc-900 dark:text-white">{osLabel(toMac.maxMacOS)}</strong>
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 space-y-4 text-sm">
          <h3 className="font-semibold text-zinc-900 dark:text-white">Ports Comparison</h3>
          <div>
            <div className="text-xs font-semibold uppercase text-zinc-500 mb-1.5">{fromMac.name}</div>
            <div className="flex flex-wrap gap-1.5">
              {fromMac.ports.map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-xs">
                  {p}
                </span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-blue-600 dark:text-blue-400 mb-1.5">{toMac.name}</div>
            <div className="flex flex-wrap gap-1.5">
              {toMac.ports.map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 text-xs font-medium">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
