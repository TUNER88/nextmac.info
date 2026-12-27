import { useEffect, useState } from "react";
import {
  MARKET_EVENT,
  resolveInitialMarket,
  type MarketId,
} from "../lib/markets";

export function useMarket(): MarketId {
  const [market, setMarketState] = useState<MarketId>("US");

  useEffect(() => {
    const sync = () => {
      const fromDom = document.documentElement.dataset.market;
      if (fromDom === "US" || fromDom === "DE" || fromDom === "UK" || fromDom === "CA" || fromDom === "AU" || fromDom === "JP") {
        setMarketState(fromDom);
        return;
      }
      setMarketState(resolveInitialMarket());
    };
    sync();
    const onMarket = (event: Event) => {
      const detail = (event as CustomEvent<MarketId>).detail;
      if (detail) setMarketState(detail);
      else sync();
    };
    window.addEventListener(MARKET_EVENT, onMarket);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(MARKET_EVENT, onMarket);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return market;
}
