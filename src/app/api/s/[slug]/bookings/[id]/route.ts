import { NextResponse } from "next/server";
import {
  getNextWaitingWithShopName,
  getShopState,
  recordNotificationLog,
  updateBookingAction,
} from "@/lib/db";
import { dispatchCustomerNotification } from "@/lib/notifications";
import { broadcastShopUpdate } from "@/lib/events";
import { isDemoSlug } from "@/lib/demoGuard";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ slug: string; id: string }> }
) {
  try {
    const { slug, id } = await context.params;
    if (isDemoSlug(slug)) {
      const state = await getShopState(slug);
      return NextResponse.json({ ok: true, demo: true, state });
    }
    const bookingId = Number(id);
    if (!Number.isFinite(bookingId)) {
      return NextResponse.json({ error: "Invalid booking ID" }, { status: 400 });
    }

    const body = await request.json();
    const action = body.action as
      | "start"
      | "complete"
      | "checkout"
      | "cancel"
      | "no_show"
      | "reassign";
    const barberId =
      body.barberId === undefined
        ? undefined
        : body.barberId === null
          ? null
          : Number(body.barberId);
    const paymentMethod = body.paymentMethod as
      | "cash"
      | "duitnow_qr"
      | "card"
      | undefined;

    await updateBookingAction(slug, {
      bookingId,
      action,
      barberId,
      paymentMethod,
    });

    if (action === "complete" || action === "checkout") {
      const next = await getNextWaitingWithShopName(slug);
      if (next) {
        const msg = `Hi ${next.customerName} (#${next.ticketCode}), you're next in 5 minutes at ${next.shopName}! Please head to your barber chair.`;
        const res = await dispatchCustomerNotification({
          phone: next.customerPhone,
          message: msg,
        });
        await recordNotificationLog(slug, {
          customerName: next.customerName,
          customerPhone: next.customerPhone,
          channel: res.channel,
          eventType: "queue_next",
          message: msg,
          status: res.status,
        });
      }
    }

    broadcastShopUpdate(slug, "booking_updated");
    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, state });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
