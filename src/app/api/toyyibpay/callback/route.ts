import { NextResponse } from "next/server";
import { activateShopSubscription } from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";

function getToyyibPayBaseUrl(): string {
  return process.env.TOYYIBPAY_SANDBOX === "true"
    ? "https://dev.toyyibpay.com"
    : "https://toyyibpay.com";
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const status = String(formData.get("status") ?? "");
    const billCode = String(formData.get("billcode") ?? "");
    const orderId = String(formData.get("order_id") ?? "");
    const slug = orderId.split("__")[0]?.trim();

    if (!slug || !billCode) {
      return NextResponse.json({ ok: false, error: "Missing order_id or billcode" }, { status: 400 });
    }

    if (status !== "1") {
      return NextResponse.json({ ok: true, status, activated: false });
    }

    // Verify bill payment status directly with ToyyibPay API before activating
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
          return NextResponse.json({ ok: true, activated: false });
        }
      }
    }

    await activateShopSubscription(slug);
    broadcastShopUpdate(slug, "subscription_activated");

    return NextResponse.json({ ok: true, slug, billCode, activated: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Callback processing failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
