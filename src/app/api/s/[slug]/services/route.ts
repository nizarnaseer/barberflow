import { NextResponse } from "next/server";
import { deleteService, getShopState, upsertService } from "@/lib/db";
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
        { error: "Service name is required." },
        { status: 400 }
      );
    }
    await upsertService(slug, {
      id: body.id ? Number(body.id) : undefined,
      name: String(body.name),
      description: body.description ? String(body.description) : "",
      price: Number(body.price ?? 0),
      durationMin: Number(body.durationMin ?? 30),
      category: body.category ? String(body.category) : "Haircut",
      isActive: body.isActive !== false,
    });
    broadcastShopUpdate(slug, "service_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save service.";
    return NextResponse.json({ error: message }, { status: 400 });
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
      return NextResponse.json({ error: "Invalid service ID" }, { status: 400 });
    }
    await deleteService(slug, id);
    broadcastShopUpdate(slug, "service_deleted");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete service.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
