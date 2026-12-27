import React, { useMemo, useState } from "react";
import type { IPad, IPhone, Mac, MacOSVersion, VintageStatus } from "../lib/schemas";
import MacosTracker from "./MacosTracker";

type Family = "mac" | "ipad" | "iphone";

interface Props {
  macs: Mac[];
  ipads: IPad[];
  iphones: IPhone[];
  macosVersions: MacOSVersion[];
  iosVersions: MacOSVersion[];
  ipadosVersions: MacOSVersion[];
}

const STATUS_BADGE: Record<VintageStatus, string> = {
  active: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  vintage: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  obsolete: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
};

const FAMILIES: { id: Family; label: string }[] = [
  { id: "mac", label: "Mac / macOS" },
  { id: "ipad", label: "iPad / iPadOS" },
  { id: "iphone", label: "iPhone / iOS" },
];

function MobileLifecycle({
  devices,
  versions,
  osName,
  family,
}: {
  devices: Array<IPad | IPhone>;
  versions: MacOSVersion[];
  osName: string;
  family: "ipad" | "iphone";
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | VintageStatus>("all");
  const map = useMemo(() => new Map(versions.map((v) => [v.version, v])), [versions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return devices
      .filter((d) => {
        if (statusFilter !== "all" && d.vintageStatus !== statusFilter) return false;
        if (!q) return true;
        return d.name.toLowerCase().includes(q) || d.releaseDate.includes(q) || d.category.includes(q);
      })
      .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate));
  }, [devices, query, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {versions.filter((v) => v.supported).slice(0, 3).map((os) => (
          <div key={os.version} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Supported</span>
              <span className="text-xs text-zinc-500 font-mono">{os.latest ?? os.version}</span>
            </div>
            <div className="mt-1 text-lg font-bold text-zinc-900 dark:text-white">{osName} {os.version}</div>
            <div className="text-xs text-zinc-500 mt-1">Released {os.releaseDate}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <input
          type="search"
          placeholder={"Search " + (family === "ipad" ? "iPad" : "iPhone") + " model or year..."}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full sm:max-w-sm min-h-11 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-base"
        />
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "vintage", "obsolete"] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={"min-h-11 px-3.5 py-2 rounded-full text-sm font-semibold capitalize cursor-pointer " + (
                statusFilter === st
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-950"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300"
              )}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="md:hidden space-y-3">
        {filtered.map((device) => {
          const maxOs = map.get(device.maxOS);
          return (
            <article key={device.slug} className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4">
              <div className="flex items-start justify-between gap-3">
                <a href={"/" + family + "/" + device.slug} className="font-semibold text-zinc-900 dark:text-white">
                  {device.name}
                </a>
                <span className={"inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize " + STATUS_BADGE[device.vintageStatus]}>
                  {device.vintageStatus}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-xs text-zinc-500">Released</dt>
                  <dd className="font-mono">{device.releaseDate.slice(0, 4)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Original OS</dt>
                  <dd>{osName} {device.minOS}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Latest supported</dt>
                  <dd>{osName} {device.maxOS}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Security updates</dt>
                  <dd className={maxOs?.supported ? "text-emerald-700 dark:text-emerald-400 font-medium" : "text-rose-600 dark:text-rose-400 font-medium"}>
                    {maxOs?.supported ? "Active" : "Ended"}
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
              <th className="py-3.5 px-4">Model</th>
              <th className="py-3.5 px-4">Released</th>
              <th className="py-3.5 px-4">Original OS</th>
              <th className="py-3.5 px-4">Latest Supported OS</th>
              <th className="py-3.5 px-4">Security Updates</th>
              <th className="py-3.5 px-4">Hardware Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {filtered.map((device) => {
              const maxOs = map.get(device.maxOS);
              return (
                <tr key={device.slug}>
                  <td className="py-3.5 px-4 font-medium">
                    <a href={"/" + family + "/" + device.slug} className="hover:text-blue-600 dark:hover:text-blue-400">{device.name}</a>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-mono text-zinc-500">{device.releaseDate.slice(0, 4)}</td>
                  <td className="py-3.5 px-4 text-xs">{osName} {device.minOS}</td>
                  <td className="py-3.5 px-4 text-xs font-medium">{osName} {device.maxOS}</td>
                  <td className="py-3.5 px-4 text-xs">
                    {maxOs?.supported ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">Active</span>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">Ended</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={"inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize " + STATUS_BADGE[device.vintageStatus]}>
                      {device.vintageStatus}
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

export default function LifecycleShell(props: Props) {
  const [family, setFamily] = useState<Family>("mac");
  return (
    <div className="space-y-6">
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Device family">
        {FAMILIES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={family === f.id}
            onClick={() => setFamily(f.id)}
            className={"min-h-11 shrink-0 px-4 py-2 rounded-full text-sm font-semibold cursor-pointer " + (
              family === f.id
                ? "bg-blue-600 text-white"
                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>
      {family === "mac" && <MacosTracker macs={props.macs} macosVersions={props.macosVersions} />}
      {family === "ipad" && <MobileLifecycle devices={props.ipads} versions={props.ipadosVersions} osName="iPadOS" family="ipad" />}
      {family === "iphone" && <MobileLifecycle devices={props.iphones} versions={props.iosVersions} osName="iOS" family="iphone" />}
    </div>
  );
}
