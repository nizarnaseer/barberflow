import { NextResponse } from "next/server";
import {
  createShop,
  getSaasPlans,
  getShowActiveShops,
  listShops,
  ShopRegistrationError,
} from "@/lib/db";
import {
  dispatchWelcomeEmailsForShop,
  notifyPlatformOwnerPlanEvent,
} from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET() {
  const [showActiveShops, plans] = await Promise.all([
    getShowActiveShops(),
    getSaasPlans(),
  ]);
  const shops = showActiveShops ? await listShops() : [];
  return NextResponse.json(
    { shops, plans, showActiveShops },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const shopName = String(body.shopName ?? "").trim();
    const slug = String(body.slug ?? "").trim();
    const ownerName = String(body.ownerName ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const email = String(body.email ?? "").trim();
    const ssmName = String(body.ssmName ?? "").trim();
    const ssmNumber = String(body.ssmNumber ?? "").trim().toUpperCase();
    const address = String(body.address ?? "").trim();
    const logoUrl = String(body.logoUrl ?? "").trim();

    if (!shopName) {
      return NextResponse.json(
        { error: "Barbershop name is required." },
        { status: 400 }
      );
    }
    if (!logoUrl) {
      return NextResponse.json(
        { error: "Barbershop logo is required." },
        { status: 400 }
      );
    }
    if (!ownerName) {
      return NextResponse.json(
        { error: "Owner / contact name is required." },
        { status: 400 }
      );
    }
    if (!/^[0-9]{9,13}$/.test(phone)) {
      return NextResponse.json(
        { error: "Phone number must contain only numbers (9–13 digits, e.g. 0123456789)." },
        { status: 400 }
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address (e.g. owner@shop.com)." },
        { status: 400 }
      );
    }
    if (!ssmName || !/^[A-Za-z0-9-]{6,20}$/.test(ssmNumber)) {
      return NextResponse.json(
        {
          error:
            "SSM number must contain only letters, numbers, or '-' (e.g. 202401012345 or 001234567-A).",
        },
        { status: 400 }
      );
    }
    if (!address) {
      return NextResponse.json(
        { error: "Shop address is required." },
        { status: 400 }
      );
    }
    if (body.termsAccepted !== true) {
      return NextResponse.json(
        {
          error:
            "Please agree to the Terms of Service and Privacy Notice to create your account.",
        },
        { status: 400 }
      );
    }

    const shop = await createShop({
      shopName,
      slug: slug || shopName,
      logoUrl,
      ownerName,
      phone,
      email,
      ssmName,
      ssmNumber,
      address,
      currency: body.currency ? String(body.currency) : "RM",
      defaultDurationMin: body.defaultDurationMin
        ? Number(body.defaultDurationMin)
        : 30,
      openHours: body.openHours ? String(body.openHours) : undefined,
      openTime: body.openTime ? String(body.openTime) : "10:00",
      closeTime: body.closeTime ? String(body.closeTime) : "22:00",
      plan: body.plan ?? "pro",
      adminPin: body.adminPin ? String(body.adminPin) : "1234",
      barberNames: Array.isArray(body.barberNames)
        ? body.barberNames.map(String)
        : undefined,
      termsAccepted: true,
      marketingOptIn: Boolean(body.marketingOptIn),
    });

    const origin = new URL(request.url).origin;
    let emailsSent = false;
    // Free trial and auto-activated Enterprise branches #2–#5 send emails right away;
    // Pending paid plans send emails only after payment is confirmed.
    if (shop.subscriptionStatus === "active") {
      emailsSent = await dispatchWelcomeEmailsForShop(shop.slug, origin);
    }

    // Notify platform owner immediately on free trial, pending signup, or branch activation
    void (async () => {
      try {
        const plans = await getSaasPlans();
        const matched = plans.find((p) => p.id === shop.plan);
        const eventType =
          shop.plan === "trial"
            ? "free_trial"
            : shop.subscriptionStatus === "active"
              ? "paid_activated"
              : "paid_pending";
        await notifyPlatformOwnerPlanEvent({
          eventType,
          shopSlug: shop.slug,
          shopName: shop.shopName,
          plan: shop.plan,
          billingCycle: shop.plan === "trial" ? undefined : "monthly",
          amountMyr: shop.plan === "trial" ? 0 : (matched?.priceMyr ?? 0),
          ownerName: shop.ownerName,
          ownerEmail: shop.email,
          ownerPhone: shop.phone,
          ssmNumber: shop.ssmNumber,
          origin,
        });
      } catch {
        // Never block shop registration if alert fails
      }
    })();

    return NextResponse.json(
      {
        shop,
        emailsSent,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof ShopRegistrationError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          existingSlug: err.existingSlug,
        },
        { status: err.status }
      );
    }
    const message =
      err instanceof Error ? err.message : "Failed to create shop.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
