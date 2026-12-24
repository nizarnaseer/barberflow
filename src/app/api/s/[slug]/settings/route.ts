import { NextResponse } from "next/server";
import { getShopState, updateShopSettings } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    await updateShopSettings(slug, body);
    broadcastShopUpdate(slug, "settings_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
