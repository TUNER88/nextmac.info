import React, { useEffect, useState } from "react";
import type { Chip, IPad, IPhone, Mac, MacOSVersion } from "../lib/schemas";
import UpgradeCompare from "./UpgradeCompare";
import MobileUpgradeCompare from "./MobileUpgradeCompare";

type Family = "mac" | "ipad" | "iphone";

interface Props {
  macs: Mac[];
  ipads: IPad[];
  iphones: IPhone[];
  chips: Chip[];
  macosVersions: MacOSVersion[];
  iosVersions: MacOSVersion[];
  ipadosVersions: MacOSVersion[];
}

const FAMILIES: { id: Family; label: string }[] = [
  { id: "mac", label: "Mac" },
  { id: "ipad", label: "iPad" },
  { id: "iphone", label: "iPhone" },
];

export default function CompareShell(props: Props) {
  const [family, setFamily] = useState<Family>("mac");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("family");
    if (requested === "ipad" || requested === "iphone" || requested === "mac") {
      setFamily(requested);
      return;
    }
    const target = params.get("target");
    if (target && props.ipads.some((d) => d.slug === target)) setFamily("ipad");
    else if (target && props.iphones.some((d) => d.slug === target)) setFamily("iphone");
  }, [props.ipads, props.iphones]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Device family">
        {FAMILIES.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={family === f.id}
            onClick={() => setFamily(f.id)}
            className={"min-h-11 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer " + (
              family === f.id
                ? "bg-blue-600 text-white"
                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-800"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {family === "mac" && (
        <UpgradeCompare macs={props.macs} chips={props.chips} macosVersions={props.macosVersions} />
      )}
      {family === "ipad" && (
        <MobileUpgradeCompare family="ipad" devices={props.ipads} chips={props.chips} osVersions={props.ipadosVersions} />
      )}
      {family === "iphone" && (
        <MobileUpgradeCompare family="iphone" devices={props.iphones} chips={props.chips} osVersions={props.iosVersions} />
      )}
    </div>
  );
}
