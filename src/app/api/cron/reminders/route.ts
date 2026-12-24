import { NextResponse } from "next/server";
import {
  getAllShopSlugs,
  getDailySummaryMetrics,
  getMonthlyInactiveCustomers,
  getShopState,
  markDailySummarySent,
  recordNotificationLog,
} from "@/lib/db";
import { runPreBookingRemindersForShop } from "@/lib/reminderWorker";
import { dispatchCustomerNotification } from "@/lib/notifications";
import {
  dispatchRenewalReminderForShop,
  sendDailySummaryEmail,
} from "@/lib/email";
import { generateDailyOwnerSummary } from "@/lib/dailySummary";
import { DEMO_SHOP_SLUG } from "@/lib/demoGuard";
import { getMalaysiaDateKey, isAfterClosingTime } from "@/lib/hours";
import {
  getRenewalDueAt,
  getShopBlockReason,
  hasProFeatures,
} from "@/lib/plans";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const origin = new URL(request.url).origin;
  const slugs = await getAllShopSlugs();
  const now = Date.now();
  let preBookSent = 0;
  let monthlySent = 0;
  let renewalRemindersSent = 0;
  let dailySummariesSent = 0;
  const todayKey = getMalaysiaDateKey(now);

  for (const slug of slugs) {
    const state = await getShopState(slug);
    const dueAt = getRenewalDueAt(state.settings);
    if (
      state.settings.subscriptionStatus === "active" &&
      dueAt !== null &&
      dueAt - now <= 3 * 86_400_000 &&
      (!state.settings.renewalRemindedAt ||
        now - state.settings.renewalRemindedAt >= 3 * 86_400_000)
    ) {
      await dispatchRenewalReminderForShop(slug, origin);
      renewalRemindersSent++;
    }

    if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
      continue;
    }
    preBookSent += await runPreBookingRemindersForShop(slug);

    const inactive = await getMonthlyInactiveCustomers(slug, false);
    for (const customer of inactive) {
      const msg = `Hey ${customer.name}, we didn't see you for a month at ${state.settings.shopName} — for sure your hair is getting long enough! Tap to pre-book your next cut anytime.`;
      const res = await dispatchCustomerNotification({
        phone: customer.phone,
        message: msg,
      });
      await recordNotificationLog(slug, {
        customerName: customer.name,
        customerPhone: customer.phone,
        channel: res.channel,
        eventType: "monthly_reminder",
        message: msg,
        status: res.status,
      });
      monthlySent++;
    }

    if (
      slug !== DEMO_SHOP_SLUG &&
      getShopBlockReason(state.settings) === null &&
      state.settings.dailySummaryEnabled &&
      state.settings.email &&
      state.settings.dailySummarySentDate !== todayKey &&
      isAfterClosingTime(state.settings.openTime, state.settings.closeTime, now)
    ) {
      try {
        const metrics = await getDailySummaryMetrics(slug);
        const { summary } = await generateDailyOwnerSummary(metrics, "en");
        await sendDailySummaryEmail({
          slug,
          to: state.settings.email,
          shopName: metrics.shopName,
          dateLabel: metrics.dateLabel,
          summary,
          metrics,
          origin,
        });
        await markDailySummarySent(slug, todayKey);
        dailySummariesSent++;
      } catch {
        // Skip failed summary without halting other shops
      }
    }
  }

  return NextResponse.json({
    ok: true,
    shopsChecked: slugs.length,
    preBookSent,
    monthlySent,
    renewalRemindersSent,
    dailySummariesSent,
  });
}
