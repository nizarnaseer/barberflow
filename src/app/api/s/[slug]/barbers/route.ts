import { NextResponse } from "next/server";
import { upsertBarber } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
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
      isOnDuty: body.isOnDuty !== false,
    });
    broadcastShopUpdate(slug, "barber_updated");
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save barber.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
