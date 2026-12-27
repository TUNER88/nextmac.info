import fs from "node:fs";
import path from "node:path";
import {
  ChipsArraySchema,
  LlmsArraySchema,
  MacOSArraySchema,
  MacsArraySchema,
} from "../src/lib/schemas.js";

const dataDir = path.resolve(process.cwd(), "data");

function readJson(filename: string): unknown {
  const fullPath = path.join(dataDir, filename);
  return JSON.parse(fs.readFileSync(fullPath, "utf-8"));
}

const chips = ChipsArraySchema.parse(readJson("chips.json"));
const macs = MacsArraySchema.parse(readJson("macs.json"));
const llms = LlmsArraySchema.parse(readJson("llms.json"));
const macos = MacOSArraySchema.parse(readJson("macos.json"));

const chipIds = new Set(chips.map((c) => c.id));
if (chipIds.size !== chips.length) {
  throw new Error("Duplicate chip id in data/chips.json");
}

const macSlugs = new Set(macs.map((m) => m.slug));
if (macSlugs.size !== macs.length) {
  throw new Error("Duplicate Mac slug in data/macs.json");
}

const llmIds = new Set(llms.map((l) => l.id));
if (llmIds.size !== llms.length) {
  throw new Error("Duplicate LLM id in data/llms.json");
}

const macosVersions = new Set(macos.map((v) => v.version));
if (macosVersions.size !== macos.length) {
  throw new Error("Duplicate macOS version in data/macos.json");
}

for (const mac of macs) {
  if (mac.prices.US !== mac.basePriceUSD) {
    throw new Error(`Mac "${mac.slug}" prices.US (${mac.prices.US}) must match basePriceUSD (${mac.basePriceUSD})`);
  }
  for (const cid of mac.chipIds) {
    if (!chipIds.has(cid)) {
      throw new Error(`Mac "${mac.slug}" references unknown chipId "${cid}"`);
    }
  }
  if (!macosVersions.has(mac.minMacOS)) {
    throw new Error(`Mac "${mac.slug}" references unknown minMacOS "${mac.minMacOS}"`);
  }
  if (!macosVersions.has(mac.maxMacOS)) {
    throw new Error(`Mac "${mac.slug}" references unknown maxMacOS "${mac.maxMacOS}"`);
  }
}

console.log(
  `Validation passed: ${chips.length} chips, ${macs.length} Macs, ${llms.length} LLMs, ${macos.length} macOS versions.`
);
