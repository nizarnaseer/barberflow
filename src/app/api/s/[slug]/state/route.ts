import { NextResponse } from "next/server";
import { getShopState } from "@/lib/db";
import { ensurePreBookReminderWorker } from "@/lib/reminderWorker";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    ensurePreBookReminderWorker();
    const { slug } = await context.params;
    const state = await getShopState(slug);
    return NextResponse.json(state, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Shop not found";
    return NextResponse.json({ error: message }, { status: 404 });
  }
}
