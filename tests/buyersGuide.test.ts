import { describe, expect, it } from "vitest";
import {
  calculateAverageCycleDays,
  daysBetween,
  evaluateBuyersGuide,
} from "../src/lib/buyersGuide";

describe("buyersGuide", () => {
  it("calculates exact UTC day differences", () => {
    expect(daysBetween("2026-10-27", new Date("2026-12-27T00:00:00Z"))).toBe(61);
  });

  it("calculates average refresh cycle from release history", () => {
    const avg = calculateAverageCycleDays([
      "2023-01-01",
      "2024-01-01",
      "2025-01-01",
    ]);
    expect(avg).toBe(366);
  });

  it("returns Buy Now for recently refreshed Macs", () => {
    const verdict = evaluateBuyersGuide(
      {
        releaseDate: "2026-10-27",
        releaseHistory: ["2024-11-08", "2026-10-27"],
      },
      new Date("2026-12-27T00:00:00Z")
    );
    expect(verdict.status).toBe("Buy Now");
    expect(verdict.daysSinceRelease).toBe(61);
  });

  it("returns Caution when approaching end of cycle", () => {
    const verdict = evaluateBuyersGuide(
      {
        releaseDate: "2026-03-11",
        releaseHistory: ["2024-03-08", "2025-03-12", "2026-03-11"],
      },
      new Date("2026-12-27T00:00:00Z")
    );
    expect(verdict.status).toBe("Caution");
  });

  it("returns Don't Buy for discontinued Macs", () => {
    const verdict = evaluateBuyersGuide(
      {
        releaseDate: "2023-06-13",
        releaseHistory: ["2019-12-10", "2023-06-13"],
        rumorNote: "Discontinued by Apple in March 2026.",
      },
      new Date("2026-12-27T00:00:00Z")
    );
    expect(verdict.status).toBe("Don't Buy");
    expect(verdict.cycleProgressPct).toBe(100);
  });
});
