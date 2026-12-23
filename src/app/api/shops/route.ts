import { NextResponse } from "next/server";
import { createShop, getSaasPlans, getShowActiveShops, listShops } from "@/lib/db";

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
    const ssmName = String(body.ssmName ?? "").trim();
    const ssmNumber = String(body.ssmNumber ?? "").trim();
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
    if (!ownerName || !phone) {
      return NextResponse.json(
        { error: "Contact name and phone number are required." },
        { status: 400 }
      );
    }
    if (!ssmName || !ssmNumber) {
      return NextResponse.json(
        { error: "SSM registered name and SSM number are required." },
        { status: 400 }
      );
    }
    if (!address) {
      return NextResponse.json(
        { error: "Shop address is required." },
        { status: 400 }
      );
    }

    const shop = await createShop({
      shopName,
      slug: slug || shopName,
      logoUrl,
      ownerName,
      phone,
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
    });

    return NextResponse.json({ shop }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create shop.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
