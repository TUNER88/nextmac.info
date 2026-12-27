export const MARKET_IDS = ["US", "DE", "UK", "CA", "AU", "JP"] as const;
export type MarketId = (typeof MARKET_IDS)[number];

export interface Market {
  id: MarketId;
  label: string;
  shortLabel: string;
  currency: "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "JPY";
  locale: string;
  taxNote: string;
  budgetMin: number;
  budgetMax: number;
  budgetStep: number;
  defaultBudget: number;
}

export const MARKETS: Record<MarketId, Market> = {
  US: {
    id: "US",
    label: "United States",
    shortLabel: "US · USD",
    currency: "USD",
    locale: "en-US",
    taxNote: "excl. tax",
    budgetMin: 700,
    budgetMax: 8000,
    budgetStep: 100,
    defaultBudget: 2500,
  },
  DE: {
    id: "DE",
    label: "Germany / EU",
    shortLabel: "DE · EUR",
    currency: "EUR",
    locale: "de-DE",
    taxNote: "incl. 19% MwSt / VAT",
    budgetMin: 800,
    budgetMax: 9500,
    budgetStep: 100,
    defaultBudget: 2900,
  },
  UK: {
    id: "UK",
    label: "United Kingdom",
    shortLabel: "UK · GBP",
    currency: "GBP",
    locale: "en-GB",
    taxNote: "incl. VAT",
    budgetMin: 700,
    budgetMax: 8000,
    budgetStep: 100,
    defaultBudget: 2500,
  },
  CA: {
    id: "CA",
    label: "Canada",
    shortLabel: "CA · CAD",
    currency: "CAD",
    locale: "en-CA",
    taxNote: "excl. tax",
    budgetMin: 900,
    budgetMax: 11000,
    budgetStep: 100,
    defaultBudget: 3500,
  },
  AU: {
    id: "AU",
    label: "Australia",
    shortLabel: "AU · AUD",
    currency: "AUD",
    locale: "en-AU",
    taxNote: "incl. GST",
    budgetMin: 1000,
    budgetMax: 13000,
    budgetStep: 100,
    defaultBudget: 4000,
  },
  JP: {
    id: "JP",
    label: "Japan",
    shortLabel: "JP · JPY",
    currency: "JPY",
    locale: "ja-JP",
    taxNote: "incl. tax",
    budgetMin: 120000,
    budgetMax: 1400000,
    budgetStep: 10000,
    defaultBudget: 420000,
  },
};

export const MARKET_STORAGE_KEY = "nextmac-market";
export const MARKET_EVENT = "nextmac:market";

export function isMarketId(value: unknown): value is MarketId {
  return typeof value === "string" && (MARKET_IDS as readonly string[]).includes(value);
}

export function detectMarketFromLanguage(language: string | undefined | null): MarketId {
  if (!language) return "US";
  const lang = language.toLowerCase();
  if (lang === "de" || lang.startsWith("de-")) return "DE";
  if (lang === "en-gb" || lang.endsWith("-gb")) return "UK";
  if (lang === "en-ca" || lang === "fr-ca" || lang.endsWith("-ca")) return "CA";
  if (lang === "en-au" || lang.endsWith("-au")) return "AU";
  if (lang === "ja" || lang.startsWith("ja-")) return "JP";
  return "US";
}

export function formatPrice(amount: number, market: MarketId): string {
  const info = MARKETS[market];
  return new Intl.NumberFormat(info.locale, {
    style: "currency",
    currency: info.currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function priceFor(
  mac: { basePriceUSD: number; prices?: Partial<Record<MarketId, number>> },
  market: MarketId
): number {
  const regional = mac.prices?.[market];
  if (typeof regional === "number" && regional > 0) return regional;
  return mac.basePriceUSD;
}

export function convertUsdEstimate(
  estimatedUSD: number,
  mac: { basePriceUSD: number; prices?: Partial<Record<MarketId, number>> },
  market: MarketId
): number {
  if (market === "US") return Math.round(estimatedUSD);
  const regionalBase = priceFor(mac, market);
  const ratio = mac.basePriceUSD > 0 ? regionalBase / mac.basePriceUSD : 1;
  const raw = estimatedUSD * ratio;
  if (market === "JP") return Math.round(raw / 100) * 100;
  return Math.round(raw);
}

export function readStoredMarket(): MarketId | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(MARKET_STORAGE_KEY);
    return isMarketId(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function resolveInitialMarket(): MarketId {
  const stored = readStoredMarket();
  if (stored) return stored;
  if (typeof navigator === "undefined") return "US";
  return detectMarketFromLanguage(navigator.language);
}

export function setMarket(market: MarketId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MARKET_STORAGE_KEY, market);
  } catch {
    // Ignore storage failures (private mode).
  }
  document.documentElement.dataset.market = market;
  window.dispatchEvent(new CustomEvent(MARKET_EVENT, { detail: market }));
}
