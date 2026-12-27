import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  IPadsArraySchema,
  IPhonesArraySchema,
  IOSArraySchema,
  IPadOSArraySchema,
  ChipsArraySchema,
} from "../src/lib/schemas";
import { evaluateBuyersGuide } from "../src/lib/buyersGuide";

const dataDir = path.resolve(process.cwd(), "data");
const read = (name: string) => JSON.parse(fs.readFileSync(path.join(dataDir, name), "utf-8"));

describe("iPad and iPhone catalog", () => {
  const chips = ChipsArraySchema.parse(read("chips.json"));
  const iphones = IPhonesArraySchema.parse(read("iphones.json"));
  const ipads = IPadsArraySchema.parse(read("ipads.json"));
  const ios = IOSArraySchema.parse(read("ios.json"));
  const ipados = IPadOSArraySchema.parse(read("ipados.json"));
  const chipIds = new Set(chips.map((c) => c.id));

  it("includes the current late-2026 iPhone lineup with six-market prices", () => {
    const current = iphones.filter((d) => d.current).map((d) => d.slug).sort();
    expect(current).toEqual([
      "iphone-16",
      "iphone-17",
      "iphone-17e",
      "iphone-18-pro",
      "iphone-18-pro-max",
      "iphone-air",
      "iphone-duo",
    ]);
    const pro = iphones.find((d) => d.slug === "iphone-18-pro")!;
    expect(pro.prices).toEqual({ US: 1199, DE: 1449, UK: 1199, CA: 1749, AU: 2099, JP: 219800 });
    expect(pro.releaseDate).toBe("2026-09-18");
  });

  it("includes the current iPad lineup and historical models back to 2020", () => {
    const current = ipads.filter((d) => d.current).map((d) => d.slug).sort();
    expect(current).toEqual([
      "ipad-a16",
      "ipad-air-11-m4",
      "ipad-air-13-m4",
      "ipad-mini-a20-pro",
      "ipad-pro-11-m5",
      "ipad-pro-13-m5",
    ]);
    expect(ipads.some((d) => d.slug === "ipad-air-4")).toBe(true);
    expect(iphones.some((d) => d.slug === "iphone-12")).toBe(true);
    const mini = ipads.find((d) => d.slug === "ipad-mini-a20-pro")!;
    expect(mini.releaseDate).toBe("2026-11-06");
    expect(mini.prices.DE).toBe(749);
  });

  it("references known chips and OS versions", () => {
    const iosVersions = new Set(ios.map((v) => v.version));
    const ipadosVersions = new Set(ipados.map((v) => v.version));
    for (const device of iphones) {
      expect(device.prices.US).toBe(device.basePriceUSD);
      for (const id of device.chipIds) expect(chipIds.has(id)).toBe(true);
      expect(iosVersions.has(device.minOS)).toBe(true);
      expect(iosVersions.has(device.maxOS)).toBe(true);
    }
    for (const device of ipads) {
      expect(device.prices.US).toBe(device.basePriceUSD);
      for (const id of device.chipIds) expect(chipIds.has(id)).toBe(true);
      expect(ipadosVersions.has(device.minOS)).toBe(true);
      expect(ipadosVersions.has(device.maxOS)).toBe(true);
    }
  });

  it("rates newly released iPhone and iPad models as Buy Now", () => {
    const now = new Date("2026-12-27T00:00:00Z");
    const duo = iphones.find((d) => d.slug === "iphone-duo")!;
    const pro = iphones.find((d) => d.slug === "iphone-18-pro")!;
    const mini = ipads.find((d) => d.slug === "ipad-mini-a20-pro")!;
    expect(evaluateBuyersGuide(duo, now).status).toBe("Buy Now");
    expect(evaluateBuyersGuide(pro, now).status).toBe("Buy Now");
    expect(evaluateBuyersGuide(mini, now).status).toBe("Buy Now");
  });

  it("syncs current iOS and iPadOS 27 from endoflife.date shape", () => {
    const ios27 = ios.find((v) => v.version === "27")!;
    const ipados27 = ipados.find((v) => v.version === "27")!;
    expect(ios27.releaseDate).toBe("2026-09-14");
    expect(ios27.supported).toBe(true);
    expect(ipados27.releaseDate).toBe("2026-09-14");
    expect(ipados27.latest).toBe("27.3.1");
  });
});
