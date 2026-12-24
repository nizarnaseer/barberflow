"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ShopState } from "./types";

export function useLiveShopState(slug: string, initialState?: ShopState | null) {
  const [state, setState] = useState<ShopState | null>(initialState ?? null);
  const [loading, setLoading] = useState(!initialState);
  const [notFound, setNotFound] = useState(false);
  const [connected, setConnected] = useState(false);
  const inFlightRef = useRef(false);

  const saveCache = useCallback(
    (data: ShopState) => {
      try {
        sessionStorage.setItem(`barbers_state_${slug}`, JSON.stringify(data));
      } catch {
        // Ignore quota exceeded
      }
    },
    [slug]
  );

  const applyState = useCallback(
    (nextState: ShopState) => {
      setState(nextState);
      saveCache(nextState);
      setNotFound(false);
      setLoading(false);
      setConnected(true);
    },
    [saveCache]
  );

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await fetch(`/api/s/${slug}/state`, { cache: "no-store" });
      if (res.status === 404) {
        setNotFound(true);
        setConnected(false);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as ShopState;
        applyState(data);
      } else {
        setConnected(false);
      }
    } catch {
      setConnected(false);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [slug, applyState]);

  useEffect(() => {
    queueMicrotask(() => {
      if (!initialState) {
        try {
          const cached = sessionStorage.getItem(`barbers_state_${slug}`);
          if (cached) {
            setState((prev) => prev ?? (JSON.parse(cached) as ShopState));
            setLoading(false);
          }
        } catch {
          // Ignore malformed cache
        }
      }
      void refresh();
    });

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    }, 8_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, slug, initialState]);

  return { state, loading, notFound, connected, refresh, applyState };
}
