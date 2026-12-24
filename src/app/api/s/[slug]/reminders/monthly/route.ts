import { NextResponse } from "next/server";
import {
  getMonthlyInactiveCustomers,
  getShopState,
  recordNotificationLog,
} from "@/lib/db";
import { dispatchCustomerNotification } from "@/lib/notifications";
import { broadcastShopUpdate } from "@/lib/events";
import { hasProFeatures } from "@/lib/plans";
import { isDemoSlug } from "@/lib/demoGuard";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (isDemoSlug(slug)) {
      return NextResponse.json({ ok: true, count: 0, demo: true });
    }
    const body = await request.json().catch(() => ({}));
    const includeAllForDemo = Boolean(body.includeAllForDemo);

    const state = await getShopState(slug);
    if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
      return NextResponse.json(
        { error: "Automated reminders require Pro plan." },
        { status: 403 }
      );
    }
    const targets = await getMonthlyInactiveCustomers(slug, includeAllForDemo);

    let sentCount = 0;
    for (const customer of targets) {
      const msg = `Hey ${customer.name}, we didn't see you for a month at ${state.settings.shopName} — for sure your hair is getting long enough! Tap to pre-book your next cut anytime.`;
      const result = await dispatchCustomerNotification({
        phone: customer.phone,
        message: msg,
      });
      await recordNotificationLog(slug, {
        customerName: customer.name,
        customerPhone: customer.phone,
        channel: result.channel,
        eventType: "monthly_reminder",
        message: msg,
        status: result.status,
      });
      sentCount++;
    }

    broadcastShopUpdate(slug, "monthly_reminders_sent");
    return NextResponse.json({ ok: true, count: sentCount });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to run monthly reminders.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
