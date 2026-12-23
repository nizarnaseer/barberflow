import { NextResponse } from "next/server";
import { createBooking, getShopState, recordNotificationLog } from "@/lib/db";
import { dispatchCustomerNotification } from "@/lib/notifications";
import { broadcastShopUpdate } from "@/lib/events";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const customerName = String(body.customerName ?? "").trim();
    const customerPhone = String(body.customerPhone ?? "").trim();

    if (!customerName) {
      return NextResponse.json(
        { error: "Customer name is required." },
        { status: 400 }
      );
    }
    if (!customerPhone) {
      return NextResponse.json(
        {
          error:
            "Phone / WhatsApp number is required for queue alerts & promotions.",
        },
        { status: 400 }
      );
    }

    const serviceIds = Array.isArray(body.serviceIds)
      ? body.serviceIds.map(Number)
      : [];
    const barberId =
      body.barberId === null || body.barberId === undefined || body.barberId === ""
        ? null
        : Number(body.barberId);
    const bookingType =
      body.bookingType === "pre_book" ? "pre_book" : "walk_in";
    const scheduledAt = body.scheduledAt ? Number(body.scheduledAt) : null;
    const depositRef = body.depositRef ? String(body.depositRef) : "";
    const styleNote = body.styleNote ? String(body.styleNote) : "";

    const booking = await createBooking(slug, {
      customerName,
      customerPhone,
      marketingOptIn: body.marketingOptIn !== false,
      barberId,
      serviceIds,
      bookingType,
      scheduledAt,
      depositRef,
      styleNote,
    });

    if (bookingType === "pre_book" && scheduledAt) {
      const state = await getShopState(slug);
      const when = new Date(scheduledAt).toLocaleString("en-MY", {
        dateStyle: "medium",
        timeStyle: "short",
      });
      const msg = `Hi ${customerName}, your pre-booking #${booking.ticketCode} at ${state.settings.shopName} is confirmed for ${when}. Please arrive within ${state.settings.gracePeriodMin} mins of your slot.`;
      const res = await dispatchCustomerNotification({
        phone: customerPhone,
        message: msg,
      });
      await recordNotificationLog(slug, {
        customerName,
        customerPhone,
        channel: res.channel,
        eventType: "prebook_confirmed",
        message: msg,
        status: res.status,
      });
    }

    broadcastShopUpdate(slug, "booking_created");
    return NextResponse.json({ booking }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create booking.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
