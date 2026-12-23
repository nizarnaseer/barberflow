import { NextResponse } from "next/server";
import { runPreBookingRemindersForShop } from "@/lib/reminderWorker";

export async function POST(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const count = await runPreBookingRemindersForShop(slug);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to run pre-book reminders.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
