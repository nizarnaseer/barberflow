import { NextResponse } from "next/server";
import { getShopState, updateShopSettings } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import { isDemoSlug } from "@/lib/demoGuard";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (isDemoSlug(slug)) {
      const state = await getShopState(slug);
      return NextResponse.json({ ok: true, demo: true, state });
    }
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
