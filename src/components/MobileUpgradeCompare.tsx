import React, { useEffect, useMemo, useState } from "react";
import type { Chip, IPad, IPhone, MacOSVersion } from "../lib/schemas";
import { useMarket } from "../lib/useMarket";
import { formatPrice, priceFor } from "../lib/markets";

type Device = IPad | IPhone;

interface Props {
  family: "ipad" | "iphone";
  devices: Device[];
  chips: Chip[];
  osVersions: MacOSVersion[];
}

function byNewest(a: Device, b: Device): number {
  return b.releaseDate.localeCompare(a.releaseDate) || a.name.localeCompare(b.name);
}

export default function MobileUpgradeCompare({ family, devices, chips, osVersions }: Props) {
  const market = useMarket();
  const chipsById = useMemo(() => new Map(chips.map((c) => [c.id, c])), [chips]);
  const osByVersion = useMemo(() => new Map(osVersions.map((v) => [v.version, v])), [osVersions]);
  const label = family === "ipad" ? "iPad" : "iPhone";
  const osName = family === "ipad" ? "iPadOS" : "iOS";

  const older = useMemo(() => [...devices].sort(byNewest), [devices]);
  const current = useMemo(
    () => devices.filter((d) => d.current && !(d.rumorNote && /discontinued/i.test(d.rumorNote))).sort(byNewest),
    [devices]
  );

  const defaultFrom = family === "iphone" ? "iphone-12" : "ipad-air-4";
  const defaultTo = family === "iphone" ? "iphone-18-pro" : "ipad-air-11-m4";
  const [fromSlug, setFromSlug] = useState(defaultFrom);
  const [toSlug, setToSlug] = useState(defaultTo);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const target = params.get("target");
    if (target && devices.some((d) => d.slug === target)) {
      const found = devices.find((d) => d.slug === target)!;
      if (found.current) setToSlug(target);
      else setFromSlug(target);
    }
  }, [devices]);

  const fromDevice = devices.find((d) => d.slug === fromSlug) ?? older[0];
  const toDevice = current.find((d) => d.slug === toSlug) ?? current[0];
  const fromChip = chipsById.get(fromDevice.chipIds[0])!;
  const toChip = chipsById.get(toDevice.chipIds[0])!;

  const metrics = [
    { label: "Single-Core CPU (Geekbench 6)", from: fromChip.geekbenchSingle, to: toChip.geekbenchSingle, unit: "pts" },
    { label: "Multi-Core CPU (Geekbench 6)", from: fromChip.geekbenchMulti, to: toChip.geekbenchMulti, unit: "pts" },
    { label: "GPU Metal (Geekbench 6)", from: fromChip.geekbenchMetal, to: toChip.geekbenchMetal, unit: "pts" },
    { label: "Memory Bandwidth", from: fromChip.memoryBandwidthGBs, to: toChip.memoryBandwidthGBs, unit: "GB/s" },
  ];

  const osLabel = (v: string) => {
    const found = osByVersion.get(v);
    return found ? osName + " " + found.version : osName + " " + v;
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-5">
          <label htmlFor="from-device" className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
            Your Current {label}
          </label>
          <select
            id="from-device"
            value={fromDevice.slug}
            onChange={(e) => setFromSlug(e.target.value)}
            className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
          >
            <optgroup label="Earlier models">
              {older.filter((d) => !d.current).map((d) => (
                <option key={d.slug} value={d.slug}>{d.name}</option>
              ))}
            </optgroup>
            <optgroup label="Current lineup">
              {older.filter((d) => d.current).map((d) => (
                <option key={d.slug} value={d.slug}>{d.name}</option>
              ))}
            </optgroup>
          </select>
          <p className="mt-2 text-sm text-zinc-500">
            Chip: <strong>{fromChip.name}</strong> · Released {fromDevice.releaseDate}
          </p>
        </div>

        <div className="rounded-2xl border-2 border-zinc-900 dark:border-white bg-white dark:bg-zinc-900 p-4 sm:p-5">
          <label htmlFor="to-device" className="block text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
            Upgrade Target
          </label>
          <select
            id="to-device"
            value={toDevice.slug}
            onChange={(e) => setToSlug(e.target.value)}
            className="w-full min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2.5 text-base font-medium"
          >
            {current.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name} (from {formatPrice(priceFor(d, market), market)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-6 space-y-5">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Performance Multipliers</h2>
        {metrics.map((m) => {
          const mult = m.to / m.from;
          const maxVal = Math.max(m.from, m.to);
          const fromPct = Math.max(6, Math.round((m.from / maxVal) * 100));
          const toPct = Math.max(6, Math.round((m.to / maxVal) * 100));
          return (
            <div key={m.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">{m.label}</span>
                <span className={"font-bold " + (mult >= 1.2 ? "text-emerald-600 dark:text-emerald-400" : mult < 0.95 ? "text-rose-600 dark:text-rose-400" : "text-zinc-700 dark:text-zinc-300")}>
                  {mult.toFixed(2)}×
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="w-16 sm:w-20 shrink-0 text-xs text-zinc-500">Current</span>
                  <div className="flex-1 min-w-0 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-zinc-400 dark:bg-zinc-600" style={{ width: fromPct + "%" }} />
                  </div>
                  <span className="w-[4.75rem] sm:w-24 shrink-0 text-right text-xs font-mono text-zinc-500">
                    {m.from.toLocaleString()} {m.unit}
                  </span>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="w-16 sm:w-20 shrink-0 text-xs font-medium text-zinc-900 dark:text-white">Upgrade</span>
                  <div className="flex-1 min-w-0 h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-600 dark:bg-blue-400" style={{ width: toPct + "%" }} />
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-6 space-y-3 text-sm">
          <h3 className="font-semibold text-zinc-900 dark:text-white">Hardware &amp; Support</h3>
          {[
            ["Starting price", formatPrice(priceFor(fromDevice, market), market) + " → " + formatPrice(priceFor(toDevice, market), market)],
            ["Video playback", fromDevice.batteryHours + "h → " + toDevice.batteryHours + "h"],
            ["Memory", fromDevice.ramGB + " GB → " + toDevice.ramGB + " GB"],
            ["Display", fromDevice.display + " → " + toDevice.display],
            ["Latest " + osName, osLabel(fromDevice.maxOS) + " → " + osLabel(toDevice.maxOS)],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-col sm:flex-row sm:justify-between gap-1 py-2 border-b border-zinc-100 dark:border-zinc-800 last:border-0">
              <span className="text-zinc-500">{k}</span>
              <span className="font-medium sm:text-right">{v}</span>
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-6 space-y-4 text-sm">
          <h3 className="font-semibold text-zinc-900 dark:text-white">Ports Comparison</h3>
          <div>
            <div className="text-xs font-semibold uppercase text-zinc-500 mb-1.5">{fromDevice.name}</div>
            <div className="flex flex-wrap gap-1.5">
              {fromDevice.ports.map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-xs">{p}</span>
              ))}
            </div>
          </div>
          <div>
            <div className="text-xs font-semibold uppercase text-blue-600 dark:text-blue-400 mb-1.5">{toDevice.name}</div>
            <div className="flex flex-wrap gap-1.5">
              {toDevice.ports.map((p) => (
                <span key={p} className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 text-xs font-medium">{p}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
