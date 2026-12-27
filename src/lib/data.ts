import chipsRaw from "../../data/chips.json";
import macsRaw from "../../data/macs.json";
import llmsRaw from "../../data/llms.json";
import macosRaw from "../../data/macos.json";
import iphonesRaw from "../../data/iphones.json";
import ipadsRaw from "../../data/ipads.json";
import iosRaw from "../../data/ios.json";
import ipadosRaw from "../../data/ipados.json";
import type { Chip, IPad, IPhone, LLM, Mac, MacOSVersion } from "./schemas";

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

export const iphones = iphonesRaw as IPhone[];
export const ipads = ipadsRaw as IPad[];
export const iosVersions = iosRaw as MacOSVersion[];
export const ipadosVersions = ipadosRaw as MacOSVersion[];

export const iphonesBySlug = new Map<string, IPhone>(iphones.map((d) => [d.slug, d]));
export const ipadsBySlug = new Map<string, IPad>(ipads.map((d) => [d.slug, d]));

export const currentIPhones = iphones.filter((d) => d.current);
export const currentIPads = ipads.filter((d) => d.current);

export const IPHONE_CATEGORY_LABELS: Record<IPhone["category"], string> = {
  pro: "iPhone Pro",
  air: "iPhone Air",
  standard: "iPhone",
  foldable: "iPhone Duo",
};

export const IPAD_CATEGORY_LABELS: Record<IPad["category"], string> = {
  "ipad-pro": "iPad Pro",
  "ipad-air": "iPad Air",
  ipad: "iPad",
  "ipad-mini": "iPad mini",
};

/** Chips that appear in at least one Mac, so /ai stays focused on Macs. */
export const macChipIds = new Set(macs.flatMap((m) => m.chipIds));
