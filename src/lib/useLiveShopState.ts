"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DEMO_SHOP_SLUG } from "./demoGuard";
import { DEMO_STORAGE_KEY, DEMO_UPDATED_EVENT } from "./demoSandbox";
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
            const parsed = JSON.parse(cached) as ShopState;
            if (typeof parsed?.settings?.loyaltyRewardLabel === "string") {
              setState((prev) => prev ?? parsed);
              setLoading(false);
            }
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

    const isDemo = slug === DEMO_SHOP_SLUG;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== DEMO_STORAGE_KEY) return;
      if (!event.newValue) {
        void refresh();
        return;
      }
      try {
        const parsed = JSON.parse(event.newValue) as ShopState;
        if (parsed?.settings?.slug === DEMO_SHOP_SLUG) {
          applyState(parsed);
        }
      } catch {
        void refresh();
      }
    };
    const onDemoUpdated = (event: Event) => {
      const detail = (event as CustomEvent<ShopState>).detail;
      if (detail?.settings?.slug === DEMO_SHOP_SLUG) {
        applyState(detail);
      } else {
        void refresh();
      }
    };

    if (isDemo) {
      window.addEventListener("storage", onStorage);
      window.addEventListener(DEMO_UPDATED_EVENT, onDemoUpdated);
    }

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      if (isDemo) {
        window.removeEventListener("storage", onStorage);
        window.removeEventListener(DEMO_UPDATED_EVENT, onDemoUpdated);
      }
    };
  }, [refresh, slug, initialState, applyState]);

  return { state, loading, notFound, connected, refresh, applyState };
}
