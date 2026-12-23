"use client";

import { useCallback, useEffect, useState } from "react";
import type { ShopState } from "./types";

export function useLiveShopState(slug: string, initialState?: ShopState | null) {
  const [state, setState] = useState<ShopState | null>(initialState ?? null);
  const [loading, setLoading] = useState(!initialState);
  const [notFound, setNotFound] = useState(false);
  const [connected, setConnected] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/s/${slug}/state`, { cache: "no-store" });
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as ShopState;
        setState(data);
        setNotFound(false);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    refresh();

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource(`/api/s/${slug}/stream`);
      eventSource.onopen = () => setConnected(true);
      eventSource.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data) as ShopState;
          setState(parsed);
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

    const interval = setInterval(refresh, 5000);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(interval);
    };
  }, [refresh, slug]);

  return { state, loading, notFound, connected, refresh };
}
