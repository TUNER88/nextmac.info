import fs from "node:fs";
import path from "node:path";
import {
  ChipsArraySchema,
  IPadOSArraySchema,
  IPadsArraySchema,
  IOSArraySchema,
  IPhonesArraySchema,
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
const iphones = IPhonesArraySchema.parse(readJson("iphones.json"));
const ipads = IPadsArraySchema.parse(readJson("ipads.json"));
const ios = IOSArraySchema.parse(readJson("ios.json"));
const ipados = IPadOSArraySchema.parse(readJson("ipados.json"));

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

function assertUnique(values: string[], label: string) {
  if (new Set(values).size !== values.length) {
    throw new Error("Duplicate " + label);
  }
}

assertUnique(macos.map((v) => v.version), "macOS version in data/macos.json");
assertUnique(ios.map((v) => v.version), "iOS version in data/ios.json");
assertUnique(ipados.map((v) => v.version), "iPadOS version in data/ipados.json");
assertUnique(iphones.map((d) => d.slug), "iPhone slug in data/iphones.json");
assertUnique(ipads.map((d) => d.slug), "iPad slug in data/ipads.json");

const macosVersions = new Set(macos.map((v) => v.version));
const iosVersions = new Set(ios.map((v) => v.version));
const ipadosVersions = new Set(ipados.map((v) => v.version));

for (const mac of macs) {
  if (mac.prices.US !== mac.basePriceUSD) {
    throw new Error("Mac " + mac.slug + " prices.US must match basePriceUSD");
  }
  for (const cid of mac.chipIds) {
    if (!chipIds.has(cid)) {
      throw new Error("Mac " + mac.slug + " references unknown chipId " + cid);
    }
  }
  if (!macosVersions.has(mac.minMacOS)) {
    throw new Error("Mac " + mac.slug + " references unknown minMacOS " + mac.minMacOS);
  }
  if (!macosVersions.has(mac.maxMacOS)) {
    throw new Error("Mac " + mac.slug + " references unknown maxMacOS " + mac.maxMacOS);
  }
}

function checkMobile(
  devices: Array<{
    slug: string;
    prices: { US: number };
    basePriceUSD: number;
    chipIds: string[];
    minOS: string;
    maxOS: string;
    releaseHistory: string[];
    releaseDate: string;
  }>,
  versions: Set<string>,
  kind: string
) {
  for (const device of devices) {
    if (device.prices.US !== device.basePriceUSD) {
      throw new Error(kind + " " + device.slug + " prices.US must match basePriceUSD");
    }
    for (const cid of device.chipIds) {
      if (!chipIds.has(cid)) {
        throw new Error(kind + " " + device.slug + " references unknown chipId " + cid);
      }
    }
    if (!versions.has(device.minOS)) {
      throw new Error(kind + " " + device.slug + " references unknown minOS " + device.minOS);
    }
    if (!versions.has(device.maxOS)) {
      throw new Error(kind + " " + device.slug + " references unknown maxOS " + device.maxOS);
    }
    if (!device.releaseHistory.includes(device.releaseDate)) {
      throw new Error(kind + " " + device.slug + " releaseHistory must include releaseDate");
    }
  }
}

checkMobile(iphones, iosVersions, "iPhone");
checkMobile(ipads, ipadosVersions, "iPad");

console.log(
  "Validation passed: " +
    chips.length + " chips, " +
    macs.length + " Macs, " +
    iphones.length + " iPhones, " +
    ipads.length + " iPads, " +
    llms.length + " LLMs, " +
    macos.length + " macOS versions, " +
    ios.length + " iOS versions, " +
    ipados.length + " iPadOS versions."
);
