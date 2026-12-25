import { NextResponse } from "next/server";
import { recordPageVisit } from "@/lib/db";

const BOT_RE =
  /bot|crawl|spider|slurp|lighthouse|pagespeed|headless|preview|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|pingdom|uptimerobot/i;

const COUNTRY_NAMES: Record<string, string> = {
  MY: "Malaysia",
  SG: "Singapore",
  ID: "Indonesia",
  BN: "Brunei",
  TH: "Thailand",
  PH: "Philippines",
  VN: "Vietnam",
  US: "United States",
  GB: "United Kingdom",
  AU: "Australia",
  IN: "India",
  JP: "Japan",
  KR: "South Korea",
  CN: "China",
  HK: "Hong Kong",
  TW: "Taiwan",
  AE: "UAE",
  SA: "Saudi Arabia",
  DE: "Germany",
  FR: "France",
  NL: "Netherlands",
  CA: "Canada",
  NZ: "New Zealand",
};

function classifyDevice(ua: string): string {
  if (/ipad|tablet|playbook|silk/i.test(ua)) return "Tablet";
  if (/mobi|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) {
    return "Mobile";
  }
  return "Desktop";
}

function classifyUtmSource(raw: string): string {
  const val = raw.trim().toLowerCase();
  if (!val) return "";
  if (val.includes("tiktok")) return "TikTok";
  if (val === "ig" || val.includes("instagram")) return "Instagram";
  if (val === "fb" || val.includes("facebook") || val.includes("meta")) {
    return "Facebook";
  }
  if (val.includes("google")) return "Google";
  if (val === "wa" || val.includes("whatsapp")) return "WhatsApp";
  if (val.includes("youtube") || val === "yt") return "YouTube";
  if (val.includes("threads")) return "Threads";
  if (val.includes("twitter") || val === "x") return "X / Twitter";
  if (val.includes("linkedin")) return "LinkedIn";
  return raw.trim().slice(0, 32);
}

function classifyReferrer(referrer: string, ownHost: string): string {
  if (!referrer) return "Direct";
  try {
    const parsed = new URL(referrer);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const normalizedOwn = ownHost.toLowerCase().replace(/^www\./, "");
    if (!host || host === normalizedOwn || host === "localhost") {
      return "Direct";
    }
    if (host.includes("tiktok.com")) return "TikTok";
    if (host.includes("instagram.com")) return "Instagram";
    if (host.includes("facebook.com") || host === "fb.com" || host === "l.facebook.com" || host === "m.facebook.com") {
      return "Facebook";
    }
    if (host.includes("google.")) return "Google";
    if (
      host.includes("bing.com") ||
      host.includes("duckduckgo.com") ||
      host.includes("yahoo.com")
    ) {
      return "Search Engine";
    }
    if (host.includes("whatsapp.com") || host === "wa.me") return "WhatsApp";
    if (host.includes("youtube.com") || host === "youtu.be") return "YouTube";
    if (host === "t.co" || host.includes("x.com") || host.includes("twitter.com")) {
      return "X / Twitter";
    }
    if (host.includes("threads.net")) return "Threads";
    return host.slice(0, 40);
  } catch {
    return "Direct";
  }
}

export async function POST(request: Request) {
  try {
    const ua = request.headers.get("user-agent") ?? "";
    if (BOT_RE.test(ua)) {
      return NextResponse.json({ ok: true, ignored: "bot" });
    }

    const rawText = await request.text();
    if (!rawText) {
      return NextResponse.json({ ok: true, ignored: "empty" });
    }
    const body = JSON.parse(rawText) as {
      path?: string;
      referrer?: string;
      utmSource?: string;
      utmMedium?: string;
      utmCampaign?: string;
      visitorId?: string;
    };

    const rawPath = String(body.path ?? "/").trim() || "/";
    if (
      rawPath.startsWith("/admin") ||
      rawPath.startsWith("/api") ||
      rawPath.length > 200
    ) {
      return NextResponse.json({ ok: true, ignored: "path" });
    }

    const reqHost = request.headers.get("host")?.split(":")[0] ?? "";
    const referrer = String(body.referrer ?? "").trim().slice(0, 300);
    const utmSource = String(body.utmSource ?? "").trim().slice(0, 64);
    const utmMedium = String(body.utmMedium ?? "").trim().slice(0, 64);
    const utmCampaign = String(body.utmCampaign ?? "").trim().slice(0, 80);
    const visitorId = String(body.visitorId ?? "anon").trim().slice(0, 64) || "anon";

    const source =
      classifyUtmSource(utmSource) || classifyReferrer(referrer, reqHost);

    const countryCode = (request.headers.get("x-vercel-ip-country") ?? "")
      .trim()
      .toUpperCase();
    const country = countryCode
      ? COUNTRY_NAMES[countryCode] ?? countryCode
      : reqHost === "localhost" || reqHost === "127.0.0.1"
        ? "Local"
        : "Unknown";

    const rawCity = request.headers.get("x-vercel-ip-city") ?? "";
    let city = "";
    if (rawCity) {
      try {
        city = decodeURIComponent(rawCity).trim().slice(0, 64);
      } catch {
        city = rawCity.trim().slice(0, 64);
      }
    }

    const device = classifyDevice(ua);

    await recordPageVisit({
      path: rawPath,
      source,
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
      country,
      city,
      device,
      visitorId,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true });
  }
}
