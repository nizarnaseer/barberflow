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

  const refresh = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await fetch(`/api/s/${slug}/state`, { cache: "no-store" });
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as ShopState;
        setState(data);
        saveCache(data);
        setNotFound(false);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  }, [slug, saveCache]);

  useEffect(() => {
    if (!initialState) {
      queueMicrotask(() => {
        try {
          const cached = sessionStorage.getItem(`barbers_state_${slug}`);
          if (cached) {
            setState((prev) => prev ?? (JSON.parse(cached) as ShopState));
            setLoading(false);
          }
        } catch {
          // Ignore malformed cache
        }
      });
    }

    void refresh();

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`/api/s/${slug}/stream`);
      eventSource.onopen = () => setConnected(true);
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as ShopState;
          setState(parsed);
          saveCache(parsed);
          setLoading(false);
          setConnected(true);
        } catch {
          // Ignore malformed event
        }
      };
      eventSource.onerror = () => {
        setConnected(false);
      };
    } catch {
      setConnected(false);
    }

    const interval = setInterval(() => {
      void refresh();
    }, 15_000);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [refresh, slug, initialState, saveCache]);

  return { state, loading, notFound, connected, refresh };
}
