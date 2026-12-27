import React, { useMemo, useState } from "react";
import type { Mac, MacOSVersion, VintageStatus } from "../lib/schemas";

interface Props {
  macs: Mac[];
  macosVersions: MacOSVersion[];
}

const STATUS_BADGE: Record<VintageStatus, string> = {
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  vintage: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  obsolete: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

export default function MacosTracker({ macs, macosVersions }: Props) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | VintageStatus>("all");
  const [familyFilter, setFamilyFilter] = useState<"all" | "silicon" | "intel">("all");

  const macosMap = useMemo(
    () => new Map(macosVersions.map((v) => [v.version, v])),
    [macosVersions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return macs
      .filter((m) => {
        if (statusFilter !== "all" && m.vintageStatus !== statusFilter) return false;
        const intel = m.chipIds.some((id) => id.startsWith("intel"));
        if (familyFilter === "intel" && !intel) return false;
        if (familyFilter === "silicon" && intel) return false;
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          m.releaseDate.includes(q) ||
          m.category.includes(q)
        );
      })
      .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  }, [macs, query, statusFilter, familyFilter]);

  const estimateHorizon = (mac: Mac): string => {
    const releaseYear = Number(mac.releaseDate.slice(0, 4));
    const maxOs = macosMap.get(mac.maxMacOS);
    if (mac.vintageStatus === "obsolete") return "Ended";
    if (maxOs && !maxOs.supported && maxOs.eol) return `Ended (${maxOs.eol.slice(0, 4)})`;
    // Apple typically provides ~7 years of major OS + ~2 more years of security patches
    const estEndYear = releaseYear + (mac.chipIds[0].startsWith("intel") ? 7 : 9);
    return `~${estEndYear}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <input
          type="search"
          placeholder="Search Mac model or year (e.g. M1, 2019, Studio)..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:max-w-sm min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-base"
        />
        <div className="flex flex-wrap gap-2">
          {([
            ["all", "All chips"],
            ["silicon", "Apple silicon"],
            ["intel", "Intel"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFamilyFilter(id)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                familyFilter === id
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
              }`}
            >
              {label}
            </button>
          ))}
          {(["all", "active", "vintage", "obsolete"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-11 px-3.5 py-2 rounded-full text-sm font-semibold capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {filtered.map((mac) => {
          const minOs = macosMap.get(mac.minMacOS);
          const maxOs = macosMap.get(mac.maxMacOS);
          return (
            <article key={mac.slug} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="font-semibold text-zinc-900 dark:text-white">
                  {mac.current ? (
                    <a href={"/mac/" + mac.slug} className="hover:text-blue-600">{mac.name}</a>
                  ) : mac.name}
                </div>
                <span className={"inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize " + STATUS_BADGE[mac.vintageStatus]}>
                  {mac.vintageStatus}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500">Released</dt>
                  <dd className="font-mono">{mac.releaseDate.slice(0, 4)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Original OS</dt>
                  <dd>macOS {mac.minMacOS} {minOs?.codename ?? ""}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Latest supported</dt>
                  <dd>macOS {mac.maxMacOS} {maxOs?.codename ?? ""}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Security updates</dt>
                  <dd className={maxOs?.supported ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-rose-600 dark:text-rose-400 font-medium"}>
                    {maxOs?.supported ? "Active (est. " + estimateHorizon(mac) + ")" : estimateHorizon(mac)}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      <div className="hidden md:block overflow-x-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-200 dark:border-zinc-800 text-xs uppercase tracking-wider text-zinc-500 bg-zinc-50/70 dark:bg-zinc-900">
            <tr>
              <th className="py-3.5 px-4">Mac Model</th>
              <th className="py-3.5 px-4">Released</th>
              <th className="py-3.5 px-4">Original OS</th>
              <th className="py-3.5 px-4">Latest Supported OS</th>
              <th className="py-3.5 px-4">Security Updates</th>
              <th className="py-3.5 px-4">Hardware Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filtered.map((mac) => {
              const minOs = macosMap.get(mac.minMacOS);
              const maxOs = macosMap.get(mac.maxMacOS);
              return (
                <tr key={mac.slug}>
                  <td className="py-3.5 px-4 font-medium text-zinc-900 dark:text-white">
                    {mac.current ? (
                      <a href={`/mac/${mac.slug}`} className="hover:text-blue-600 dark:hover:text-blue-400">
                        {mac.name}
                      </a>
                    ) : (
                      mac.name
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-zinc-500">
                    {mac.releaseDate.slice(0, 4)}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-zinc-600 dark:text-zinc-400">
                    macOS {mac.minMacOS} {minOs?.codename ?? ""}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium">
                    macOS {mac.maxMacOS} {maxOs?.codename ?? ""}
                  </td>
                  <td className="py-3.5 px-4 text-xs">
                    {maxOs?.supported ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        Active (est. {estimateHorizon(mac)})
                      </span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        {estimateHorizon(mac)}
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${STATUS_BADGE[mac.vintageStatus]}`}
                    >
                      {mac.vintageStatus}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
