"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const VID_KEY = "barbers_vid";
const ATTR_KEY = "barbers_attr";
const LAST_HIT_PREFIX = "barbers_hit_";

function getOrCreateVisitorId(): string {
  try {
    let vid = localStorage.getItem(VID_KEY);
    if (!vid) {
      vid =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VID_KEY, vid);
    }
    return vid;
  } catch {
    return `v_${Date.now()}`;
  }
}

interface StoredAttribution {
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
}

function getAttribution(): StoredAttribution {
  const params = new URLSearchParams(window.location.search);
  const urlUtmSource = params.get("utm_source") ?? "";
  const urlUtmMedium = params.get("utm_medium") ?? "";
  const urlUtmCampaign = params.get("utm_campaign") ?? "";
  const rawRef = document.referrer ?? "";

  let isExternalRef = false;
  if (rawRef) {
    try {
      const refHost = new URL(rawRef).hostname.replace(/^www\./, "");
      const ownHost = window.location.hostname.replace(/^www\./, "");
      isExternalRef = Boolean(refHost && refHost !== ownHost);
    } catch {
      isExternalRef = false;
    }
  }

  try {
    const savedRaw = sessionStorage.getItem(ATTR_KEY);
    const saved = savedRaw ? (JSON.parse(savedRaw) as StoredAttribution) : null;
    if (urlUtmSource || isExternalRef || !saved) {
      const next: StoredAttribution = {
        referrer: isExternalRef ? rawRef : (saved?.referrer ?? ""),
        utmSource: urlUtmSource || (saved?.utmSource ?? ""),
        utmMedium: urlUtmMedium || (saved?.utmMedium ?? ""),
        utmCampaign: urlUtmCampaign || (saved?.utmCampaign ?? ""),
      };
      sessionStorage.setItem(ATTR_KEY, JSON.stringify(next));
      return next;
    }
    return saved;
  } catch {
    return {
      referrer: isExternalRef ? rawRef : "",
      utmSource: urlUtmSource,
      utmMedium: urlUtmMedium,
      utmCampaign: urlUtmCampaign,
    };
  }
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;

    const timer = setTimeout(() => {
      try {
        const hitKey = `${LAST_HIT_PREFIX}${pathname}`;
        const prev = Number(sessionStorage.getItem(hitKey) ?? "0");
        const now = Date.now();
        if (now - prev < 60_000) return;
        sessionStorage.setItem(hitKey, String(now));
      } catch {
        // Ignore sessionStorage restrictions
      }

      const attr = getAttribution();
      const payload = JSON.stringify({
        path: pathname,
        referrer: attr.referrer,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
        visitorId: getOrCreateVisitorId(),
      });

      if (
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        const blob = new Blob([payload], { type: "application/json" });
        const sent = navigator.sendBeacon("/api/track", blob);
        if (sent) return;
      }

      void fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }, 1200);

    return () => clearTimeout(timer);
  }, [pathname]);

  return null;
}
