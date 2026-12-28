import { NextResponse } from "next/server";
import {
  deleteBarber,
  getShopState,
  normalizeBarberDutyStatus,
  updateBarberDutyStatus,
  upsertBarber,
} from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import { isDemoSlug } from "@/lib/demoGuard";
import type { BarberDutyStatus } from "@/lib/types";

const VALID_DUTY_STATUSES: BarberDutyStatus[] = [
  "available",
  "busy",
  "break",
  "on_leave",
];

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
      dutyStatus:
        body.dutyStatus !== undefined
          ? normalizeBarberDutyStatus(body.dutyStatus)
          : undefined,
      commissionPct:
        body.commissionPct !== undefined
          ? Number(body.commissionPct)
          : undefined,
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
    const id = Number(body.id);
    const dutyStatus = String(body.dutyStatus ?? "").toLowerCase() as BarberDutyStatus;
    if (!Number.isFinite(id) || id <= 0) {
      return NextResponse.json({ error: "Invalid barber ID." }, { status: 400 });
    }
    if (!VALID_DUTY_STATUSES.includes(dutyStatus)) {
      return NextResponse.json(
        { error: "Invalid barber status." },
        { status: 400 }
      );
    }
    await updateBarberDutyStatus(slug, id, dutyStatus);
    broadcastShopUpdate(slug, "barber_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update barber status.";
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
