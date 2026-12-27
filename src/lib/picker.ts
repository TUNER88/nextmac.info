import type { Chip, Mac } from "./schemas";
import { evaluateBuyersGuide, type BuyersGuideVerdict } from "./buyersGuide";
import { convertUsdEstimate, priceFor, type MarketId } from "./markets";

export type Workload =
  | "everyday"
  | "coding"
  | "photo-video"
  | "3d-pro"
  | "local-ai";

export type Portability = "ultra-portable" | "laptop" | "desktop";
export type LocalAiInterest = "none" | "casual" | "heavy";
export type StorageNeed = "light" | "moderate" | "heavy";

export interface PickerInput {
  workload: Workload;
  portability: Portability;
  externalMonitors: 0 | 1 | 2 | 3;
  budgetUSD: number;
  market?: MarketId;
  localAi: LocalAiInterest;
  storage: StorageNeed;
}

export interface PickerRecommendation {
  mac: Mac;
  chip: Chip;
  minRamGB: number;
  recommendedRamGB: number;
  minSsdGB: number;
  recommendedSsdGB: number;
  estimatedPriceUSD: number;
  estimatedPrice: number;
  score: number;
  verdict: BuyersGuideVerdict;
  reasons: string[];
  dontOverpayNote: string;
}

function pickNearestRam(options: number[], target: number): number {
  const sorted = [...options].sort((a, b) => a - b);
  for (const opt of sorted) {
    if (opt >= target) return opt;
  }
  return sorted[sorted.length - 1];
}

export function recommendMacs(
  input: PickerInput,
  currentMacs: Mac[],
  chipsById: Map<string, Chip>,
  now: Date = new Date()
): PickerRecommendation[] {
  const market: MarketId = input.market ?? "US";
  const activeMacs = currentMacs.filter(
    (m) => m.current && !(m.rumorNote && /discontinued/i.test(m.rumorNote))
  );

  let targetMinRam = 16;
  let targetRecRam = 16;
  if (input.workload === "everyday") {
    targetMinRam = input.budgetUSD < 950 ? 8 : 16;
    targetRecRam = 16;
  } else if (input.workload === "coding") {
    targetMinRam = 16;
    targetRecRam = 24;
  } else if (input.workload === "photo-video") {
    targetMinRam = 24;
    targetRecRam = 36;
  } else if (input.workload === "3d-pro") {
    targetMinRam = 36;
    targetRecRam = 64;
  } else if (input.workload === "local-ai") {
    targetMinRam = 32;
    targetRecRam = 64;
  }

  if (input.localAi === "casual") {
    targetMinRam = Math.max(targetMinRam, 24);
    targetRecRam = Math.max(targetRecRam, 32);
  } else if (input.localAi === "heavy") {
    targetMinRam = Math.max(targetMinRam, 48);
    targetRecRam = Math.max(targetRecRam, 128);
  }

  const minSsdGB =
    input.storage === "light" ? 512 : input.storage === "moderate" ? 1000 : 2000;
  const recommendedSsdGB =
    input.storage === "light" ? 512 : input.storage === "moderate" ? 1000 : 2000;

  const candidates: PickerRecommendation[] = [];

  for (const mac of activeMacs) {
    const isLaptop = mac.batteryHours !== null;
    const verdict = evaluateBuyersGuide(mac, now);

    for (let idx = 0; idx < mac.chipIds.length; idx++) {
      const chip = chipsById.get(mac.chipIds[idx]);
      if (!chip) continue;

      let score = 50;
      const reasons: string[] = [];

      // Portability match
      if (input.portability === "desktop") {
        if (!isLaptop) {
          score += 25;
          reasons.push("Desktop form factor gives better sustained cooling and value per dollar.");
        } else {
          score -= 15;
        }
      } else if (input.portability === "ultra-portable") {
        if (mac.category === "macbook-air") {
          score += 28;
          reasons.push("Thin, fanless chassis built for daily travel.");
        } else if (mac.slug === "macbook-pro-14") {
          score += 14;
        } else if (!isLaptop) {
          score -= 35;
        } else {
          score -= 5;
        }
      } else {
        // general laptop
        if (isLaptop) {
          score += 22;
        } else {
          score -= 30;
        }
      }

      // External monitors requirement
      if (chip.maxExternalDisplays >= input.externalMonitors) {
        score += 12;
        if (input.externalMonitors >= 2) {
          reasons.push(`Supports up to ${chip.maxExternalDisplays} external displays natively.`);
        }
      } else {
        score -= 40;
      }

      // RAM capability & tier estimate
      const minRamGB = pickNearestRam(chip.ramOptionsGB, targetMinRam);
      const recommendedRamGB = pickNearestRam(chip.ramOptionsGB, targetRecRam);
      const maxChipRam = Math.max(...chip.ramOptionsGB);

      if (maxChipRam >= targetRecRam) {
        score += 16;
      } else if (maxChipRam >= targetMinRam) {
        score += 6;
      } else {
        score -= 28;
      }

      // Workload & GPU/bandwidth fit
      if (input.workload === "everyday") {
        if (chip.id === "a18-pro" || chip.id === "m5" || chip.id === "m6") {
          score += 18;
          reasons.push("Fast single-core performance without paying for unused Pro/Max GPU cores.");
        } else {
          score -= 12;
        }
      } else if (input.workload === "coding") {
        if (chip.id === "m6" || chip.id === "m5" || chip.id === "m5-pro") {
          score += 20;
          reasons.push("High single- and multi-core throughput for fast builds, Docker, and IDEs.");
        }
      } else if (input.workload === "photo-video") {
        if (chip.id === "m5-pro" || chip.id === "m5-max") {
          score += 22;
          reasons.push("Dual media engines and high memory bandwidth accelerate 4K/8K timelines.");
        } else if (chip.id === "m6") {
          score += 10;
        }
      } else if (input.workload === "3d-pro") {
        if (chip.id === "m5-max" || chip.id === "m5-ultra") {
          score += 28;
          reasons.push("40–80 GPU cores with hardware ray tracing handle heavy 3D renders.");
        } else if (chip.id === "m5-pro") {
          score += 10;
        } else {
          score -= 18;
        }
      } else if (input.workload === "local-ai") {
        if (chip.memoryBandwidthGBs >= 600) {
          score += 30;
          reasons.push(`${chip.memoryBandwidthGBs} GB/s memory bandwidth delivers fast local LLM token generation.`);
        } else if (chip.memoryBandwidthGBs >= 300) {
          score += 18;
          reasons.push(`${chip.memoryBandwidthGBs} GB/s bandwidth comfortably runs 14B–35B local models.`);
        } else {
          score -= 15;
        }
      }

      if (input.localAi === "heavy" && chip.memoryBandwidthGBs >= 600) {
        score += 15;
      }

      // Rough price estimate (base + chip tier bump + RAM step above base)
      const tierBump = idx === 0 ? 0 : idx === 1 ? 700 : 1600;
      const baseRam = Math.min(...chip.ramOptionsGB);
      const ramExtraSteps = Math.max(0, Math.round((recommendedRamGB - baseRam) / 16));
      const estimatedPriceUSD = mac.basePriceUSD + tierBump + Math.min(ramExtraSteps, 4) * 200;
      const regionalBase = priceFor(mac, market);
      const estimatedPrice = convertUsdEstimate(estimatedPriceUSD, mac, market);
      void regionalBase;

      if (estimatedPrice <= input.budgetUSD) {
        score += 18;
      } else if (estimatedPrice <= input.budgetUSD * 1.15) {
        score += 4;
      } else {
        const over = estimatedPrice - input.budgetUSD;
        const unit = market === "JP" ? 15000 : 100;
        score -= Math.min(45, Math.round(over / unit));
      }

      // Slight preference for fresh Buyer's Guide status
      if (verdict.status === "Buy Now") score += 6;
      if (verdict.status === "Caution") score -= 4;
      if (verdict.status === "Don't Buy") score -= 12;

      const dontOverpayNote = buildDontOverpayNote(input, chip, mac, recommendedRamGB);

      candidates.push({
        mac,
        chip,
        minRamGB,
        recommendedRamGB,
        minSsdGB,
        recommendedSsdGB,
        estimatedPriceUSD,
        estimatedPrice,
        score,
        verdict,
        reasons: reasons.slice(0, 3),
        dontOverpayNote,
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score).slice(0, 4);
}

function buildDontOverpayNote(
  input: PickerInput,
  chip: Chip,
  mac: Mac,
  recRamGB: number
): string {
  if (input.workload === "everyday") {
    return "Skip Pro/Max chips and 2TB+ internal SSDs — base storage plus cloud or a cheap external USB-C SSD saves hundreds.";
  }
  if (input.storage === "heavy") {
    return `Prioritize ${recRamGB}GB Unified Memory over Apple's 4TB/8TB SSD upgrades — Thunderbolt 5 external NVMe drives cost a fraction as much.`;
  }
  if (input.workload === "coding" && input.localAi === "none") {
    return `You don't need an M5 Max or Ultra for software development; ${chip.name} with ${recRamGB}GB RAM is the sweet spot.`;
  }
  if (mac.batteryHours === null) {
    return "Pair this desktop with a third-party 4K/5K monitor and external Thunderbolt SSD instead of paying Apple's top-tier storage markup.";
  }
  return `Spend upgrade budget on Unified Memory (${recRamGB}GB) first; you can never upgrade RAM later, whereas storage is easy to expand externally.`;
}
