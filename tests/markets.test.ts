import { describe, expect, it } from "vitest";
import {
  convertUsdEstimate,
  detectMarketFromLanguage,
  formatPrice,
  priceFor,
} from "../src/lib/markets";

const mac = {
  basePriceUSD: 1299,
  prices: { US: 1299, DE: 1399, UK: 1299, CA: 1799, AU: 2099, JP: 224800 },
};

describe("markets", () => {
  it("detects Germany from navigator language", () => {
    expect(detectMarketFromLanguage("de")).toBe("DE");
    expect(detectMarketFromLanguage("de-DE")).toBe("DE");
    expect(detectMarketFromLanguage("en-GB")).toBe("UK");
    expect(detectMarketFromLanguage("fr-CA")).toBe("CA");
    expect(detectMarketFromLanguage("en-AU")).toBe("AU");
    expect(detectMarketFromLanguage("ja-JP")).toBe("JP");
    expect(detectMarketFromLanguage("en-US")).toBe("US");
    expect(detectMarketFromLanguage(undefined)).toBe("US");
  });

  it("formats regional prices with the market currency", () => {
    expect(formatPrice(1299, "US")).toContain("1,299");
    expect(formatPrice(1399, "DE")).toMatch(/1\.399/);
    expect(formatPrice(1299, "UK")).toContain("1,299");
    expect(formatPrice(224800, "JP")).toMatch(/224,800/);
  });

  it("returns the regional price and falls back to USD", () => {
    expect(priceFor(mac, "DE")).toBe(1399);
    expect(priceFor({ basePriceUSD: 999 }, "DE")).toBe(999);
  });

  it("scales USD estimates into the selected market", () => {
    expect(convertUsdEstimate(1299, mac, "US")).toBe(1299);
    expect(convertUsdEstimate(1299, mac, "DE")).toBe(1399);
  });
});
