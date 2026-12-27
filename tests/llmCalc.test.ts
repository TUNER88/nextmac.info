import { describe, expect, it } from "vitest";
import {
  bestQuantizationForMac,
  calculateOsHeadroomGB,
  estimateTokensPerSec,
  evaluateLlmFit,
} from "../src/lib/llmCalc";
import type { LLM } from "../src/lib/schemas";

const denseLlm: LLM = {
  id: "llama3.3-70b",
  name: "Llama 3.3 70B",
  family: "Llama",
  paramsB: 70.6,
  activeParamsB: 70.6,
  isMoE: false,
  quantizations: { Q4_K_M: 42.5, Q8_0: 75.0, FP16: 141.2 },
  contextOverheadGB: 4.0,
  ollamaTag: "llama3.3:70b",
  hfRepo: "meta-llama/Llama-3.3-70B-Instruct",
  updatedAt: "2026-12-27",
};

const moeLlm: LLM = {
  id: "qwen4-35b-a3b",
  name: "Qwen 4 35B-A3B",
  family: "Qwen",
  paramsB: 35.0,
  activeParamsB: 3.5,
  isMoE: true,
  quantizations: { Q4_K_M: 21.5, Q8_0: 37.2, FP16: 70.0 },
  contextOverheadGB: 2.5,
  ollamaTag: "qwen4:35b-a3b",
  hfRepo: "Qwen/Qwen4-35B-A3B",
  updatedAt: "2026-12-27",
};

describe("llmCalc", () => {
  it("reserves reasonable OS headroom", () => {
    expect(calculateOsHeadroomGB(16)).toBe(4);
    expect(calculateOsHeadroomGB(64)).toBe(16);
    expect(calculateOsHeadroomGB(128)).toBe(16);
  });

  it("rejects models that exceed usable RAM", () => {
    const res = evaluateLlmFit({ memoryBandwidthGBs: 307 }, 32, denseLlm, "Q4_K_M");
    expect(res.fits).toBe(false);
    expect(res.estimatedTokPerSec).toBe(0);
  });

  it("estimates tok/s from memory bandwidth for fitting models", () => {
    const res = evaluateLlmFit({ memoryBandwidthGBs: 614 }, 64, denseLlm, "Q4_K_M");
    expect(res.fits).toBe(true);
    expect(res.estimatedTokPerSec).toBeCloseTo(estimateTokensPerSec(614, 42.5), 1);
  });

  it("uses active parameters for faster MoE tok/s estimates", () => {
    const res = evaluateLlmFit({ memoryBandwidthGBs: 307 }, 48, moeLlm, "Q4_K_M");
    expect(res.fits).toBe(true);
    expect(res.activeSizeGB).toBeLessThan(5);
    expect(res.estimatedTokPerSec).toBeGreaterThan(80);
  });

  it("selects the highest quantization that fits", () => {
    const best = bestQuantizationForMac({ memoryBandwidthGBs: 614 }, 128, denseLlm);
    expect(best?.quant).toBe("Q8_0");
  });
});
