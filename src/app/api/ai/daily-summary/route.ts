import { NextResponse } from "next/server";
import { getDailySummaryMetrics, getShopState } from "@/lib/db";
import { generateDailyOwnerSummary } from "@/lib/dailySummary";
import { DEMO_SHOP_SLUG } from "@/lib/demoGuard";
import { sendDailySummaryEmail } from "@/lib/email";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";
import type { DailySummaryMetrics } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slug = String(body.slug ?? "").trim();
    const lang = body.lang === "bm" ? "bm" : "en";
    const sendEmail = Boolean(body.sendEmail);

    if (!slug) {
      return NextResponse.json(
        { error: "Shop slug is required." },
        { status: 400 }
      );
    }

    const isDemo = slug === DEMO_SHOP_SLUG;
    let metrics: DailySummaryMetrics;
    let ownerEmail = "";

    if (isDemo) {
      metrics = body.demoMetrics
        ? (body.demoMetrics as DailySummaryMetrics)
        : await getDailySummaryMetrics(slug);
    } else {
      const state = await getShopState(slug);
      const blockReason = getShopBlockReason(state.settings);
      if (blockReason !== null) {
        return NextResponse.json(
          {
            error:
              blockReason === "trial_expired"
                ? "Your 7-day free trial has expired. Please subscribe to a package to continue."
                : "Active subscription required for AI Daily Summary.",
          },
          { status: 403 }
        );
      }
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return NextResponse.json(
          { error: "AI Daily Owner Summary requires Pro plan." },
          { status: 403 }
        );
      }
      ownerEmail = state.settings.email;
      metrics = await getDailySummaryMetrics(slug);
    }

    const { summary, source } = await generateDailyOwnerSummary(metrics, lang);

    if (sendEmail) {
      if (isDemo) {
        return NextResponse.json({
          summary,
          source,
          metrics,
          emailSent: true,
          provider: "simulated",
          demo: true,
        });
      }
      if (!ownerEmail) {
        return NextResponse.json(
          { error: "No owner email address configured for this shop." },
          { status: 400 }
        );
      }
      const origin = new URL(request.url).origin;
      const emailRes = await sendDailySummaryEmail({
        slug,
        to: ownerEmail,
        shopName: metrics.shopName,
        dateLabel: metrics.dateLabel,
        summary,
        metrics,
        origin,
      });
      return NextResponse.json({
        summary,
        source,
        metrics,
        emailSent: emailRes.sent,
        provider: emailRes.provider,
      });
    }

    return NextResponse.json({ summary, source, metrics });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate daily summary.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
