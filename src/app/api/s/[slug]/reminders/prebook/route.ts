import { NextResponse } from "next/server";
import { getShopState } from "@/lib/db";
import { hasProFeatures } from "@/lib/plans";
import { runPreBookingRemindersForShop } from "@/lib/reminderWorker";
import { isDemoSlug } from "@/lib/demoGuard";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (isDemoSlug(slug)) {
      return NextResponse.json({ ok: true, count: 0, demo: true });
    }
    const state = await getShopState(slug);
    if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
      return NextResponse.json(
        { error: "Automated reminders require Pro plan." },
        { status: 403 }
      );
    }
    const count = await runPreBookingRemindersForShop(slug);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to run pre-book reminders.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
