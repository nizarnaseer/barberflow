import { NextResponse } from "next/server";
import {
  activateShopSubscription,
  getLatestPaidReceiptForShop,
  getSaasPlans,
  getShopState,
  getToyyibPayConfig,
  recordPaymentAttempt,
  updatePaymentAttemptStatus,
} from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import {
  dispatchWelcomeEmailsForShop,
  notifyPlatformOwnerPlanEvent,
} from "@/lib/email";
import { isDemoSlug } from "@/lib/demoGuard";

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
    if (isDemoSlug(slug)) {
      return NextResponse.json({ ok: true, activated: true, demo: true });
    }
    const { searchParams } = new URL(request.url);
    if (searchParams.get("action") === "latest_receipt") {
      const receipt = await getLatestPaidReceiptForShop(slug);
      return NextResponse.json({ ok: true, receipt });
    }
    const billCode = searchParams.get("billcode") ?? "";
    const statusId = searchParams.get("status_id") ?? "";
    const planParam = searchParams.get("plan") ?? "";
    const cycleParam = searchParams.get("cycle") ?? "";
    const billingCycle: "monthly" | "yearly" =
      cycleParam === "yearly" ? "yearly" : "monthly";
    const validPlan =
      planParam === "starter" || planParam === "pro" || planParam === "enterprise"
        ? planParam
        : undefined;

    if (!billCode || statusId !== "1") {
      if (billCode && statusId) {
        await updatePaymentAttemptStatus(
          billCode,
          statusId === "3" ? "failed" : "pending_payment",
          statusId
        );
      }
      return NextResponse.json({ ok: false, activated: false, statusId });
    }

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
          await updatePaymentAttemptStatus(billCode, "pending_payment", statusId);
          return NextResponse.json({ ok: false, activated: false });
        }
      }
    }

    await activateShopSubscription(slug, validPlan, billingCycle);
    await updatePaymentAttemptStatus(billCode, "paid", "1");
    broadcastShopUpdate(slug, "subscription_activated");
    const origin = new URL(request.url).origin;
    await dispatchWelcomeEmailsForShop(slug, origin);
    try {
      const [shopState, allPlans] = await Promise.all([
        getShopState(slug),
        getSaasPlans(),
      ]);
      const targetId = validPlan ?? shopState.settings.plan;
      const matched = allPlans.find((p) => p.id === targetId);
      const amt =
        billingCycle === "yearly"
          ? matched && matched.yearlyPriceMyr > 0
            ? matched.yearlyPriceMyr
            : (matched?.priceMyr ?? 0) * 12
          : (matched?.priceMyr ?? 0);
      await notifyPlatformOwnerPlanEvent({
        eventType: "paid_activated",
        shopSlug: slug,
        shopName: shopState.settings.shopName,
        plan: targetId,
        billingCycle,
        amountMyr: amt,
        ownerName: shopState.settings.ownerName,
        ownerEmail: shopState.settings.email,
        ownerPhone: shopState.settings.phone,
        ssmNumber: shopState.settings.ssmNumber,
        origin,
      });
    } catch {
      // Non-blocking alert
    }
    const receipt = await getLatestPaidReceiptForShop(slug);
    return NextResponse.json({
      ok: true,
      activated: true,
      plan: validPlan,
      billingCycle,
      receipt,
    });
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
    if (isDemoSlug(slug)) {
      return NextResponse.json({
        ok: true,
        method: "toyyibpay",
        redirectUrl: `/${slug}/admin`,
        demo: true,
      });
    }
    const body = await request.json();
    const rawTarget = String(body.targetPlan ?? "");
    const billingCycle: "monthly" | "yearly" =
      body.billingCycle === "yearly" ? "yearly" : "monthly";
    const state = await getShopState(slug);
    const effectivePlan: "starter" | "pro" | "enterprise" =
      rawTarget === "starter" || rawTarget === "pro" || rawTarget === "enterprise"
        ? rawTarget
        : state.settings.plan === "trial"
          ? "pro"
          : (state.settings.plan as "starter" | "pro" | "enterprise");
    const plans = await getSaasPlans();
    const matchedPlan = plans.find((p) => p.id === effectivePlan);
    const origin = new URL(request.url).origin;
    const baseMonthlyCents = matchedPlan
      ? Math.round(matchedPlan.priceMyr * 100)
      : getDefaultPlanAmountCents(effectivePlan);
    const amountCents =
      billingCycle === "yearly"
        ? matchedPlan && matchedPlan.yearlyPriceMyr > 0
          ? Math.round(matchedPlan.yearlyPriceMyr * 100)
          : baseMonthlyCents * 12
        : baseMonthlyCents;

    // 1. ToyyibPay (Malaysian FPX Online Banking & DuitNow QR)
    const tp = await getToyyibPayConfig();
    if (tp.secretKey && tp.categoryCode) {
      const baseUrl = tp.sandbox
        ? "https://dev.toyyibpay.com"
        : "https://toyyibpay.com";
      const phoneDigits = state.settings.phone.replace(/[^0-9]/g, "") || "0123456789";
      const cycleTag = billingCycle === "yearly" ? "Yearly" : "Monthly";
      const billName = `Barbers ${effectivePlan.toUpperCase()} ${cycleTag}`.slice(0, 30);
      const billDescription = `${cycleTag} ${effectivePlan.toUpperCase()} subscription for ${state.settings.shopName}`.slice(0, 100);

      const form = new URLSearchParams({
        userSecretKey: tp.secretKey,
        categoryCode: tp.categoryCode,
        billName,
        billDescription,
        billPriceSetting: "1",
        billPayorInfo: "1",
        billAmount: String(amountCents),
        billReturnUrl: `${origin}/${slug}/billing?plan=${effectivePlan}&cycle=${billingCycle}`,
        billCallbackUrl: `${origin}/api/toyyibpay/callback`,
        billExternalReferenceNo: `${slug}__${effectivePlan}__${billingCycle}__${Date.now()}`,
        billTo: (state.settings.ownerName || state.settings.shopName).slice(0, 100),
        billEmail: state.settings.email || "billing@barbers.com.my",
        billPhone: phoneDigits,
        // "0" exposes all enabled channels on your ToyyibPay merchant account (FPX & DuitNow QR)
        billPaymentChannel: "0",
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

      const checkoutUrl = `${baseUrl}/${billCode}`;
      await recordPaymentAttempt({
        shopSlug: slug,
        shopName: state.settings.shopName,
        ownerName: state.settings.ownerName,
        ownerEmail: state.settings.email,
        ownerPhone: state.settings.phone,
        ssmNumber: state.settings.ssmNumber,
        plan: effectivePlan,
        billingCycle,
        amountMyr: amountCents / 100,
        billCode,
        checkoutUrl,
        externalRef: form.get("billExternalReferenceNo") ?? "",
      });

      return NextResponse.json({
        checkoutUrl,
        billCode,
        method: "toyyibpay",
      });
    }

    // 2. Demo / Sandbox fallback when ToyyibPay keys are not yet configured in /admin
    await activateShopSubscription(slug, effectivePlan, billingCycle);
    broadcastShopUpdate(slug, "subscription_activated");
    await dispatchWelcomeEmailsForShop(slug, origin);
    try {
      await notifyPlatformOwnerPlanEvent({
        eventType: "paid_activated",
        shopSlug: slug,
        shopName: state.settings.shopName,
        plan: effectivePlan,
        billingCycle,
        amountMyr: amountCents / 100,
        ownerName: state.settings.ownerName,
        ownerEmail: state.settings.email,
        ownerPhone: state.settings.phone,
        ssmNumber: state.settings.ssmNumber,
        origin,
      });
    } catch {
      // Non-blocking alert
    }
    return NextResponse.json({
      ok: true,
      method: "toyyibpay",
      redirectUrl: `/${slug}/admin`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Billing failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
