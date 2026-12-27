import { describe, expect, it } from "vitest";
import { chipsById, currentMacs } from "../src/lib/data";
import { recommendMacs } from "../src/lib/picker";

describe("picker", () => {
  it("recommends a Mac Studio with high bandwidth for heavy local AI desktop users", () => {
    const recs = recommendMacs(
      {
        workload: "local-ai",
        portability: "desktop",
        externalMonitors: 2,
        budgetUSD: 6000,
        localAi: "heavy",
        storage: "moderate",
      },
      currentMacs,
      chipsById,
      new Date("2026-12-27T00:00:00Z")
    );
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].mac.slug).toBe("mac-studio");
    expect(recs[0].recommendedRamGB).toBeGreaterThanOrEqual(128);
  });

  it("recommends an affordable laptop for everyday ultra-portable use on a tight budget", () => {
    const recs = recommendMacs(
      {
        workload: "everyday",
        portability: "ultra-portable",
        externalMonitors: 1,
        budgetUSD: 1400,
        localAi: "none",
        storage: "light",
      },
      currentMacs,
      chipsById,
      new Date("2026-12-27T00:00:00Z")
    );
    expect(recs.length).toBeGreaterThan(0);
    expect(recs[0].mac.category).toBe("macbook-air");
  });

  it("never recommends a discontinued Mac", () => {
    const recs = recommendMacs(
      {
        workload: "3d-pro",
        portability: "desktop",
        externalMonitors: 3,
        budgetUSD: 10000,
        localAi: "heavy",
        storage: "heavy",
      },
      currentMacs,
      chipsById,
      new Date("2026-12-27T00:00:00Z")
    );
    expect(recs.some((r) => r.mac.slug === "mac-pro")).toBe(false);
  });
});
