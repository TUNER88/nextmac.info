import type { Mac } from "./schemas";

export type BuyersGuideStatus = "Buy Now" | "Neutral" | "Caution" | "Don't Buy";

export interface BuyersGuideVerdict {
  status: BuyersGuideStatus;
  daysSinceRelease: number;
  averageCycleDays: number;
  cycleProgressPct: number;
  summary: string;
}

const MS_PER_DAY = 86_400_000;
const DEFAULT_ANNUAL_CYCLE = 365;

export function daysBetween(startIso: string, endDate: Date): number {
  const start = new Date(`${startIso}T00:00:00Z`).getTime();
  const end = Date.UTC(
    endDate.getUTCFullYear(),
    endDate.getUTCMonth(),
    endDate.getUTCDate()
  );
  return Math.max(0, Math.round((end - start) / MS_PER_DAY));
}

export function calculateAverageCycleDays(releaseHistory: string[]): number {
  if (releaseHistory.length < 2) {
    return DEFAULT_ANNUAL_CYCLE;
  }
  const sorted = [...releaseHistory].sort();
  let totalDays = 0;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sorted[i]}T00:00:00Z`).getTime();
    totalDays += Math.max(1, Math.round((curr - prev) / MS_PER_DAY));
  }
  return Math.round(totalDays / (sorted.length - 1));
}

export function evaluateBuyersGuide(
  mac: Pick<Mac, "releaseDate" | "releaseHistory" | "rumorNote">,
  now: Date = new Date()
): BuyersGuideVerdict {
  const daysSinceRelease = daysBetween(mac.releaseDate, now);
  const averageCycleDays = calculateAverageCycleDays(mac.releaseHistory);
  const ratio = averageCycleDays > 0 ? daysSinceRelease / averageCycleDays : 1;
  const cycleProgressPct = Math.min(100, Math.round(ratio * 100));

  const isDiscontinued =
    typeof mac.rumorNote === "string" &&
    /discontinued/i.test(mac.rumorNote);

  if (isDiscontinued) {
    return {
      status: "Don't Buy",
      daysSinceRelease,
      averageCycleDays,
      cycleProgressPct: 100,
      summary: "Discontinued by Apple — consider a current alternative instead.",
    };
  }

  let status: BuyersGuideStatus;
  let summary: string;

  if (ratio < 0.45) {
    status = "Buy Now";
    summary = "Recently updated — near the start of its product cycle.";
  } else if (ratio < 0.75) {
    status = "Neutral";
    summary = "Mid-cycle — fine to buy if you need a Mac now.";
  } else if (ratio < 0.95) {
    status = "Caution";
    summary = "Approaching end of cycle — a refresh is likely within months.";
  } else {
    status = "Don't Buy";
    summary = "Past its average refresh window — hold off unless urgent.";
  }

  return {
    status,
    daysSinceRelease,
    averageCycleDays,
    cycleProgressPct,
    summary,
  };
}
