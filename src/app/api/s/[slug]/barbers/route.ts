import { NextResponse } from "next/server";
import { deleteBarber, getShopState, upsertBarber } from "@/lib/db";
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
        { error: "Barber name is required." },
        { status: 400 }
      );
    }
    await upsertBarber(slug, {
      id: body.id ? Number(body.id) : undefined,
      name: String(body.name),
      specialty: body.specialty ? String(body.specialty) : "Master Barber",
      avatarColor: body.avatarColor ? String(body.avatarColor) : "#D4A853",
      avatarUrl: body.avatarUrl !== undefined ? String(body.avatarUrl) : undefined,
      isOnDuty: body.isOnDuty !== false,
    });
    broadcastShopUpdate(slug, "barber_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save barber.";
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
      return NextResponse.json({ error: "Invalid barber ID" }, { status: 400 });
    }
    await deleteBarber(slug, id);
    broadcastShopUpdate(slug, "barber_deleted");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to remove barber.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
