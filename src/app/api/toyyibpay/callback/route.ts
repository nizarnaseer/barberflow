import { NextResponse } from "next/server";
import { activateShopSubscription, getToyyibPayConfig } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import { dispatchWelcomeEmailsForShop } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const status = String(formData.get("status") ?? "");
    const billCode = String(formData.get("billcode") ?? "");
    const orderId = String(formData.get("order_id") ?? "");
    const orderParts = orderId.split("__");
    const slug = orderParts[0]?.trim();
    const rawPlan = orderParts[1]?.trim() ?? "";
    const rawCycle = orderParts[2]?.trim() ?? "";
    const parsedPlan =
      rawPlan === "starter" || rawPlan === "pro" || rawPlan === "enterprise"
        ? rawPlan
        : undefined;
    const parsedCycle: "monthly" | "yearly" =
      rawCycle === "yearly" ? "yearly" : "monthly";

    if (!slug || !billCode) {
      return NextResponse.json({ ok: false, error: "Missing order_id or billcode" }, { status: 400 });
    }

    if (status !== "1") {
      return NextResponse.json({ ok: true, status, activated: false });
    }

    // Verify bill payment status directly with ToyyibPay API before activating
    const tp = await getToyyibPayConfig();
    if (tp.secretKey) {
      const baseUrl = tp.sandbox
        ? "https://dev.toyyibpay.com"
        : "https://toyyibpay.com";
      const verifyBody = new URLSearchParams({
        billCode,
        billpaymentStatus: "1",
      });
      const verifyRes = await fetch(
        `${baseUrl}/index.php/api/getBillTransactions`,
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
          return NextResponse.json({ ok: true, activated: false });
        }
      }
    }

    await activateShopSubscription(slug, parsedPlan, parsedCycle);
    broadcastShopUpdate(slug, "subscription_activated");
    const origin = new URL(request.url).origin;
    await dispatchWelcomeEmailsForShop(slug, origin);

    return NextResponse.json({
      ok: true,
      slug,
      billCode,
      activated: true,
      billingCycle: parsedCycle,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Callback processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
