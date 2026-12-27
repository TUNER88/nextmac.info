import chipsRaw from "../../data/chips.json";
import macsRaw from "../../data/macs.json";
import llmsRaw from "../../data/llms.json";
import macosRaw from "../../data/macos.json";
import type { Chip, LLM, Mac, MacOSVersion } from "./schemas";

export const chips = chipsRaw as Chip[];
export const macs = macsRaw as Mac[];
export const llms = llmsRaw as LLM[];
export const macosVersions = macosRaw as MacOSVersion[];

export const chipsById = new Map<string, Chip>(chips.map((c) => [c.id, c]));
export const macsBySlug = new Map<string, Mac>(macs.map((m) => [m.slug, m]));
export const macosByVersion = new Map<string, MacOSVersion>(
  macosVersions.map((v) => [v.version, v])
);

export const currentMacs = macs.filter((m) => m.current);

export const CATEGORY_LABELS: Record<Mac["category"], string> = {
  "macbook-air": "MacBook Air & Neo",
  "macbook-pro": "MacBook Pro",
  "mac-mini": "Mac mini",
  imac: "iMac",
  "mac-studio": "Mac Studio",
  "mac-pro": "Mac Pro",
};

export function getChip(id: string): Chip {
  const chip = chipsById.get(id);
  if (!chip) throw new Error(`Unknown chip id: ${id}`);
  return chip;
}

export function getMacOSLabel(version: string): string {
  const found = macosByVersion.get(version);
  return found ? `macOS ${found.version} ${found.codename}` : `macOS ${version}`;
}
