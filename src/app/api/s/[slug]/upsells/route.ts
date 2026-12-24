import { NextResponse } from "next/server";
import {
  deleteServiceUpsell,
  getShopState,
  upsertServiceUpsell,
} from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import { isDemoSlug } from "@/lib/demoGuard";

export async function POST(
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
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json(
        { error: "Add-on name is required." },
        { status: 400 }
      );
    }
    await upsertServiceUpsell(slug, {
      id: body.id ? Number(body.id) : undefined,
      name: String(body.name),
      pitch: body.pitch ? String(body.pitch) : "",
      price: Number(body.price ?? 0),
      durationMin: Number(body.durationMin ?? 10),
      triggerCategory: body.triggerCategory
        ? String(body.triggerCategory)
        : "All",
      isActive: body.isActive !== false,
    });
    broadcastShopUpdate(slug, "upsell_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save upsell add-on.";
    const status = message.includes("Pro plan") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (isDemoSlug(slug)) {
      const state = await getShopState(slug);
      return NextResponse.json({ ok: true, demo: true, state });
    }
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get("id"));
    if (!Number.isFinite(id)) {
      return NextResponse.json({ error: "Invalid add-on ID" }, { status: 400 });
    }
    await deleteServiceUpsell(slug, id);
    broadcastShopUpdate(slug, "upsell_deleted");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete upsell add-on.";
    const status = message.includes("Pro plan") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
