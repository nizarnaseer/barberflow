import { NextResponse } from "next/server";
import { createBooking, getShopState, recordNotificationLog } from "@/lib/db";
import { dispatchCustomerNotification } from "@/lib/notifications";
import { broadcastShopUpdate } from "@/lib/events";
import { isDemoSlug } from "@/lib/demoGuard";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const customerName = String(body.customerName ?? "").trim();
    const customerPhone = String(body.customerPhone ?? "").trim();
    const staffAssisted = Boolean(body.staffAssisted);

    if (!customerName) {
      return NextResponse.json(
        { error: "Customer name is required." },
        { status: 400 }
      );
    }
    if (!customerPhone && !staffAssisted) {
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
    const upsellIds = Array.isArray(body.upsellIds)
      ? body.upsellIds.map(Number).filter((n: number) => Number.isFinite(n))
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
    const redeemLoyalty = Boolean(body.redeemLoyalty);

    if (isDemoSlug(slug)) {
      const state = await getShopState(slug);
      const selected = state.services.filter(
        (s) => s.isActive && serviceIds.includes(s.id)
      );
      const selectedUpsells = state.settings.upsellEnabled
        ? (state.upsells ?? []).filter(
            (u) => u.isActive && upsellIds.includes(u.id)
          )
        : [];
      const totalDurationMin =
        selected.reduce((sum, s) => sum + s.durationMin, 0) +
          selectedUpsells.reduce((sum, u) => sum + u.durationMin, 0) || 30;
      const basePrice =
        selected.reduce((sum, s) => sum + s.price, 0) +
        selectedUpsells.reduce((sum, u) => sum + u.price, 0);
      const loyaltyDiscountAmount =
        redeemLoyalty && state.settings.loyaltyEnabled
          ? Math.min(basePrice, Math.max(0, state.settings.loyaltyDiscountAmount))
          : 0;
      const totalPrice = Math.max(0, basePrice - loyaltyDiscountAmount);
      const serviceNames =
        [...selected.map((s) => s.name), ...selectedUpsells.map((u) => u.name)].join(
          " + "
        ) || "Haircut";
      const assignedBarber =
        barberId !== null
          ? state.barbers.find((b) => b.id === barberId) ?? null
          : bookingType === "pre_book"
            ? state.barbers.find((b) => b.isOnDuty) ?? null
            : null;
      const now = Date.now();
      return NextResponse.json(
        {
          booking: {
            id: now,
            shopId: state.settings.id,
            ticketCode: "A06",
            customerName,
            customerPhone,
            marketingOptIn: body.marketingOptIn !== false,
            barberId: assignedBarber?.id ?? null,
            barberName: assignedBarber?.name ?? "Any Barber",
            serviceIds,
            serviceNames,
            totalDurationMin,
            totalPrice,
            bookingType,
            scheduledAt: bookingType === "pre_book" ? scheduledAt : null,
            depositRef,
            styleNote,
            loyaltyRewardApplied: redeemLoyalty && state.settings.loyaltyEnabled,
            loyaltyDiscountAmount,
            status: "waiting",
            paymentStatus: "unpaid",
            paymentMethod: "",
            createdAt: now,
            startedAt: null,
            estimatedEndAt: null,
            completedAt: null,
          },
          demo: true,
        },
        { status: 201 }
      );
    }

    const booking = await createBooking(slug, {
      customerName,
      customerPhone,
      marketingOptIn: body.marketingOptIn !== false,
      barberId,
      serviceIds,
      upsellIds,
      bookingType,
      scheduledAt,
      depositRef,
      styleNote,
      redeemLoyalty,
      staffAssisted,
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
