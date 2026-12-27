import type { Chip, LLM, Quantization } from "./schemas";

export interface LlmFitResult {
  fits: boolean;
  comfort: "comfortable" | "tight" | "too-large";
  totalRequiredGB: number;
  usableRamGB: number;
  osHeadroomGB: number;
  estimatedTokPerSec: number;
  activeSizeGB: number;
}

export const QUANT_ORDER: Quantization[] = ["FP16", "Q8_0", "Q4_K_M"];

const BYTES_PER_PARAM: Record<Quantization, number> = {
  Q4_K_M: 0.62,
  Q8_0: 1.07,
  FP16: 2.0,
};

/**
 * Reserve OS headroom: ~25% of unified memory, clamped to at least 4 GB (for 8–16GB Macs)
 * and capped at 16 GB on very high-memory workstations (96–512GB).
 */
export function calculateOsHeadroomGB(ramGB: number): number {
  if (ramGB <= 8) return 2.5;
  const pct = ramGB * 0.25;
  return Math.min(16, Math.max(4, Math.round(pct * 10) / 10));
}

export function estimateActiveSizeGB(llm: LLM, quant: Quantization): number {
  if (!llm.isMoE) {
    return llm.quantizations[quant];
  }
  const activeRatio = Math.min(1, llm.activeParamsB / llm.paramsB);
  const byRatio = llm.quantizations[quant] * activeRatio;
  const byBytes = llm.activeParamsB * BYTES_PER_PARAM[quant];
  // Use average of ratio-scaled size and theoretical bytes/param for stability
  return Math.max(0.5, Math.round(((byRatio + byBytes) / 2) * 10) / 10);
}

/**
 * Estimate token generation speed (tok/s) from memory bandwidth:
 * memoryBandwidthGBs * 0.75 / activeModelSizeGB
 */
export function estimateTokensPerSec(
  memoryBandwidthGBs: number,
  activeSizeGB: number
): number {
  if (activeSizeGB <= 0 || memoryBandwidthGBs <= 0) return 0;
  const raw = (memoryBandwidthGBs * 0.75) / activeSizeGB;
  return Math.round(raw * 10) / 10;
}

export function evaluateLlmFit(
  chip: Pick<Chip, "memoryBandwidthGBs">,
  ramGB: number,
  llm: LLM,
  quant: Quantization
): LlmFitResult {
  const osHeadroomGB = calculateOsHeadroomGB(ramGB);
  const usableRamGB = Math.max(0, Math.round((ramGB - osHeadroomGB) * 10) / 10);
  const totalRequiredGB =
    Math.round((llm.quantizations[quant] + llm.contextOverheadGB) * 10) / 10;

  const fits = totalRequiredGB <= usableRamGB;
  const comfort: LlmFitResult["comfort"] = !fits
    ? "too-large"
    : totalRequiredGB <= usableRamGB * 0.82
      ? "comfortable"
      : "tight";

  const activeSizeGB = estimateActiveSizeGB(llm, quant);
  const estimatedTokPerSec = fits
    ? estimateTokensPerSec(chip.memoryBandwidthGBs, activeSizeGB)
    : 0;

  return {
    fits,
    comfort,
    totalRequiredGB,
    usableRamGB,
    osHeadroomGB,
    estimatedTokPerSec,
    activeSizeGB,
  };
}

export function bestQuantizationForMac(
  chip: Pick<Chip, "memoryBandwidthGBs">,
  ramGB: number,
  llm: LLM
): { quant: Quantization; fit: LlmFitResult } | null {
  for (const quant of QUANT_ORDER) {
    const fit = evaluateLlmFit(chip, ramGB, llm, quant);
    if (fit.fits) {
      return { quant, fit };
    }
  }
  return null;
}
