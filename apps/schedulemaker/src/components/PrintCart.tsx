"use client";

import { useEffect, useState } from "react";
import { MAX_CART_LINES, selection, type PosterOffer } from "@/lib/posters";
import { cleanState, type SheetState } from "@/lib/sheetState";

export type CartLine = { size: string; quantity: number; state: SheetState; image?: string };

const storageKey = "fixaschemat.printCart";
const pendingKey = storageKey + ".checkout";

const cartChanged = "fixaschemat:cart-changed";

export function useCartCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    function refresh() {
      try {
        const lines = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
        setCount(lines.reduce((sum: number, line: CartLine) =>
          sum + (selection(line.size, line.quantity) ? Number(line.quantity) : 0), 0));
      } catch { setCount(0); }
    }
    refresh();
    window.addEventListener(cartChanged, refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener(cartChanged, refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  return count;
}

// The editor and upload page mount independently. Keep private copies in this tab only.
export function usePrintCart(offer: PosterOffer | null) {
  const [ready, setReady] = useState(false);
  const [cart, setLines] = useState<CartLine[]>([]);
  useEffect(() => {
    setReady(true);
    if (!offer) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
      if (!Array.isArray(saved) || saved.length > MAX_CART_LINES) return;
      const lines: CartLine[] = [];
      for (const line of saved) {
        const state = cleanState(line?.state);
        if (!state || !offer.some(o => o.size === line.size) ||
            !Number.isInteger(line.quantity) || !selection(line.size, line.quantity)) continue;
        const image = typeof line.image === "string" && /^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(line.image)
          ? line.image : undefined;
        lines.push({ size: line.size, quantity: line.quantity, state, image });
      }
      setLines(lines);
    } catch { /* Storage may be disabled. */ }
  }, [offer]);

  function setCart(lines: CartLine[]) {
    try {
      sessionStorage.removeItem(pendingKey);
      if (!lines.length) sessionStorage.removeItem(storageKey);
      else {
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(lines));
        } catch {
          // Prefer the actual print data over thumbnails when space runs low.
          sessionStorage.setItem(storageKey, JSON.stringify(lines.map(({ size, quantity, state }) => ({ size, quantity, state }))));
        }
      }
    } catch { return false; }
    setLines(lines);
    window.dispatchEvent(new Event(cartChanged));
    return true;
  }
  return { cart, setCart, ready };
}

export function markCheckout(key: string) {
  try { sessionStorage.setItem(pendingKey, key); } catch { /* Optional cleanup */ }
}

export function ClearPaidCart({ receipt }: { receipt: string }) {
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem(pendingKey);
      if (pending && (pending === receipt || receipt === "1")) {
        sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(pendingKey);
        window.dispatchEvent(new Event(cartChanged));
      }
    } catch { /* Storage may be disabled. */ }
  }, [receipt]);
  return null;
}
