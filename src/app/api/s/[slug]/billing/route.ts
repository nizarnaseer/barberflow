import { NextResponse } from "next/server";
import { activateShopSubscription, getSaasPlans, getShopState } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";

function getToyyibPayBaseUrl(): string {
  return process.env.TOYYIBPAY_SANDBOX === "true"
    ? "https://dev.toyyibpay.com"
    : "https://toyyibpay.com";
}

function getDefaultPlanAmountCents(plan: string): number {
  if (plan === "enterprise") return 19900;
  if (plan === "starter") return 4900;
  return 9900;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);
    const billCode = searchParams.get("billcode") ?? "";
    const statusId = searchParams.get("status_id") ?? "";

    if (!billCode || statusId !== "1") {
      return NextResponse.json({ ok: false, activated: false });
    }

    const secretKey = process.env.TOYYIBPAY_SECRET_KEY;
    if (secretKey) {
      const verifyBody = new URLSearchParams({
        billCode,
        billpaymentStatus: "1",
      });
      const verifyRes = await fetch(
        `${getToyyibPayBaseUrl()}/index.php/api/getBillTransactions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: verifyBody.toString(),
        }
      );
      if (verifyRes.ok) {
        const txns = (await verifyRes.json()) as Array<{ billpaymentStatus?: string }>;
        const paid = Array.isArray(txns) && txns.some((t) => t.billpaymentStatus === "1");
        if (!paid) {
          return NextResponse.json({ ok: false, activated: false });
        }
      }
    }

    await activateShopSubscription(slug);
    broadcastShopUpdate(slug, "subscription_activated");
    return NextResponse.json({ ok: true, activated: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Verification failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const method = String(body.method ?? "toyyibpay");
    const state = await getShopState(slug);
    const plans = await getSaasPlans();
    const matchedPlan = plans.find((p) => p.id === state.settings.plan);
    const origin = new URL(request.url).origin;
    const amountCents = matchedPlan
      ? Math.round(matchedPlan.priceMyr * 100)
      : getDefaultPlanAmountCents(state.settings.plan);

    // 1. ToyyibPay (Malaysian FPX Online Banking)
    const toyyibSecret = process.env.TOYYIBPAY_SECRET_KEY;
    const toyyibCategory = process.env.TOYYIBPAY_CATEGORY_CODE;
    if ((method === "toyyibpay" || method === "fpx") && toyyibSecret && toyyibCategory) {
      const baseUrl = getToyyibPayBaseUrl();
      const phoneDigits = state.settings.phone.replace(/[^0-9]/g, "") || "0123456789";
      const billName = `Barbers ${state.settings.plan.toUpperCase()} Plan`.slice(0, 30);
      const billDescription = `Monthly subscription for ${state.settings.shopName}`.slice(0, 100);

      const form = new URLSearchParams({
        userSecretKey: toyyibSecret,
        categoryCode: toyyibCategory,
        billName,
        billDescription,
        billPriceSetting: "1",
        billPayorInfo: "1",
        billAmount: String(amountCents),
        billReturnUrl: `${origin}/s/${slug}/billing`,
        billCallbackUrl: `${origin}/api/toyyibpay/callback`,
        billExternalReferenceNo: `${slug}__${Date.now()}`,
        billTo: (state.settings.ownerName || state.settings.shopName).slice(0, 100),
        billEmail: "billing@barbers.com.my",
        billPhone: phoneDigits,
        billPaymentChannel: "0", // FPX Online Banking
      });

      const tpRes = await fetch(`${baseUrl}/index.php/api/createBill`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });

      if (!tpRes.ok) {
        return NextResponse.json(
          { error: "ToyyibPay gateway error. Please try again." },
          { status: 502 }
        );
      }

      const tpData = (await tpRes.json()) as Array<{ BillCode?: string }>;
      const billCode = Array.isArray(tpData) ? tpData[0]?.BillCode : undefined;
      if (!billCode) {
        return NextResponse.json(
          { error: "ToyyibPay did not return a BillCode. Check category/secret key." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        checkoutUrl: `${baseUrl}/${billCode}`,
        billCode,
        method: "toyyibpay",
      });
    }

    // 2. Stripe MY (Card / FPX)
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (stripeKey) {
      const form = new URLSearchParams({
        mode: "payment",
        "payment_method_types[0]": "card",
        "payment_method_types[1]": "fpx",
        "line_items[0][price_data][currency]": "myr",
        "line_items[0][price_data][unit_amount]": String(amountCents),
        "line_items[0][price_data][product_data][name]": `Barbers ${state.settings.plan.toUpperCase()} Plan (${state.settings.shopName})`,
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

    // 3. Demo / Sandbox fallback when gateway env keys are not yet configured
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
