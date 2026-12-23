import { NextResponse } from "next/server";
import { activateShopSubscription, getShopState } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const method = String(body.method ?? "fpx");
    const state = await getShopState(slug);

    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey) {
      const origin = new URL(request.url).origin;
      const amountCents =
        state.settings.plan === "enterprise"
          ? 19900
          : state.settings.plan === "starter"
            ? 4900
            : 9900;
      const form = new URLSearchParams({
        mode: "payment",
        "payment_method_types[0]": "card",
        "payment_method_types[1]": "fpx",
        "line_items[0][price_data][currency]": "myr",
        "line_items[0][price_data][unit_amount]": String(amountCents),
        "line_items[0][price_data][product_data][name]": `BarberFlow ${state.settings.plan.toUpperCase()} Plan (${state.settings.shopName})`,
        "line_items[0][quantity]": "1",
        success_url: `${origin}/s/${slug}/admin?billing=success`,
        cancel_url: `${origin}/s/${slug}/billing?cancelled=1`,
      });

      const stripeRes = await fetch(
        "https://api.stripe.com/v1/checkout/sessions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      if (stripeRes.ok) {
        const session = (await stripeRes.json()) as { url?: string };
        if (session.url) {
          await activateShopSubscription(slug);
          broadcastShopUpdate(slug, "subscription_activated");
          return NextResponse.json({ checkoutUrl: session.url, method });
        }
      }
    }

    await activateShopSubscription(slug);
    broadcastShopUpdate(slug, "subscription_activated");
    return NextResponse.json({
      ok: true,
      method,
      redirectUrl: `/s/${slug}/admin`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Billing failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
