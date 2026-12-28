import { NextResponse } from "next/server";
import {
  activateShopSubscription,
  deleteShopBySlug,
  extendShopBillingByDays,
  getEmailConfig,
  getSaasPlans,
  getShowActiveShops,
  getToyyibPayConfig,
  getTrafficAnalytics,
  listPaymentAttempts,
  listPlatformAlerts,
  listShops,
  saveEmailConfig,
  saveToyyibPayConfig,
  setShowActiveShops,
  updatePaymentAttemptStatus,
  updateShopByPlatformAdmin,
  upsertSaasPlan,
} from "@/lib/db";
import { broadcastShopUpdate } from "@/lib/events";
import {
  dispatchRenewalReminderForShop,
  sendTestOwnerAlertEmail,
} from "@/lib/email";
import { getSubscriptionHealth } from "@/lib/plans";
import type { SaasPlanConfig } from "@/lib/types";

export const dynamic = "force-dynamic";

function isAuthorizedPin(pin: string): boolean {
  const expected = process.env.PLATFORM_ADMIN_PIN || "9999";
  return pin === expected;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const rawDays = Number(url.searchParams.get("days") ?? "30");
  const days = rawDays === 1 ? 1 : rawDays === 7 ? 7 : 30;

  const [plans, shops, tp, showActiveShops, emailCfg, analytics, alerts, paymentAttempts] =
    await Promise.all([
      getSaasPlans(),
      listShops(),
      getToyyibPayConfig(),
      getShowActiveShops(),
      getEmailConfig(),
      getTrafficAnalytics(days),
      listPlatformAlerts(25),
      listPaymentAttempts(50),
    ]);
  return NextResponse.json(
    {
      plans,
      shops,
      showActiveShops,
      analytics,
      alerts,
      paymentAttempts,
      email: {
        configured: Boolean(emailCfg.apiKey),
        apiKeyHint: emailCfg.apiKey ? `••••${emailCfg.apiKey.slice(-4)}` : "",
        emailFrom: emailCfg.emailFrom,
        notifyEmail: emailCfg.notifyEmail,
      },
      toyyibpay: {
        configured: Boolean(tp.secretKey && tp.categoryCode),
        hasSecretKey: Boolean(tp.secretKey),
        secretKeyHint: tp.secretKey
          ? `••••${tp.secretKey.slice(-4)}`
          : "",
        categoryCode: tp.categoryCode,
        sandbox: tp.sandbox,
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body.action ?? "");
    const pin = String(body.pin ?? "");

    if (!isAuthorizedPin(pin)) {
      return NextResponse.json(
        { error: "Invalid Platform Super-Admin PIN." },
        { status: 401 }
      );
    }

    if (action === "verify_pin") {
      return NextResponse.json({ ok: true });
    }

    if (action === "update_plan") {
      const plan = body.plan as SaasPlanConfig;
      if (!plan || !["trial", "starter", "pro", "enterprise"].includes(plan.id)) {
        return NextResponse.json({ error: "Invalid plan ID." }, { status: 400 });
      }
      const plans = await upsertSaasPlan(plan);
      return NextResponse.json({ ok: true, plans });
    }

    if (action === "update_shop") {
      const slug = String(body.slug ?? "").trim();
      if (!slug) {
        return NextResponse.json({ error: "Missing shop slug." }, { status: 400 });
      }
      if (
        body.plan !== undefined &&
        !["trial", "starter", "pro", "enterprise", "lifetime"].includes(
          String(body.plan)
        )
      ) {
        return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
      }
      await updateShopByPlatformAdmin(slug, {
        plan: body.plan,
        subscriptionStatus: body.subscriptionStatus,
        nextBillingAt:
          body.nextBillingAt !== undefined ? body.nextBillingAt : undefined,
      });
      const shops = await listShops();
      return NextResponse.json({ ok: true, shops });
    }

    if (action === "extend_billing") {
      const slug = String(body.slug ?? "").trim();
      if (!slug) {
        return NextResponse.json({ error: "Missing shop slug." }, { status: 400 });
      }
      await extendShopBillingByDays(slug, Number(body.days ?? 30));
      const shops = await listShops();
      return NextResponse.json({ ok: true, shops });
    }

    if (action === "send_renewal_reminder") {
      const slug = String(body.slug ?? "").trim();
      if (!slug) {
        return NextResponse.json({ error: "Missing shop slug." }, { status: 400 });
      }
      const origin = new URL(request.url).origin;
      const result = await dispatchRenewalReminderForShop(slug, origin);
      const shops = await listShops();
      return NextResponse.json({ ok: true, result, shops });
    }

    if (action === "send_all_due_reminders") {
      const origin = new URL(request.url).origin;
      const force = Boolean(body.force);
      const currentShops = await listShops();
      const now = Date.now();
      let sentCount = 0;
      for (const s of currentShops) {
        if (s.plan === "lifetime") continue;
        const health = getSubscriptionHealth(s);
        if (health !== "expired" && health !== "expiring_soon") continue;
        if (
          !force &&
          s.renewalRemindedAt &&
          now - s.renewalRemindedAt < 24 * 60 * 60 * 1000
        ) {
          continue;
        }
        await dispatchRenewalReminderForShop(s.slug, origin);
        sentCount++;
      }
      const shops = await listShops();
      return NextResponse.json({ ok: true, sentCount, shops });
    }

    if (action === "delete_shop") {
      const slug = String(body.slug ?? "").trim();
      if (!slug) {
        return NextResponse.json({ error: "Missing shop slug." }, { status: 400 });
      }
      await deleteShopBySlug(slug);
      const shops = await listShops();
      return NextResponse.json({ ok: true, shops });
    }

    if (action === "save_toyyibpay") {
      const saved = await saveToyyibPayConfig({
        secretKey:
          typeof body.secretKey === "string" ? body.secretKey : undefined,
        categoryCode: String(body.categoryCode ?? ""),
        sandbox: Boolean(body.sandbox),
      });
      return NextResponse.json({
        ok: true,
        toyyibpay: {
          configured: Boolean(saved.secretKey && saved.categoryCode),
          hasSecretKey: Boolean(saved.secretKey),
          secretKeyHint: saved.secretKey
            ? `••••${saved.secretKey.slice(-4)}`
            : "",
          categoryCode: saved.categoryCode,
          sandbox: saved.sandbox,
        },
      });
    }

    if (action === "set_show_active_shops") {
      const show = await setShowActiveShops(Boolean(body.showActiveShops));
      return NextResponse.json({ ok: true, showActiveShops: show });
    }

    if (action === "save_email") {
      const saved = await saveEmailConfig({
        apiKey: typeof body.apiKey === "string" ? body.apiKey : undefined,
        emailFrom: String(body.emailFrom ?? ""),
        notifyEmail:
          typeof body.notifyEmail === "string" ? body.notifyEmail : undefined,
      });
      return NextResponse.json({
        ok: true,
        email: {
          configured: Boolean(saved.apiKey),
          apiKeyHint: saved.apiKey ? `••••${saved.apiKey.slice(-4)}` : "",
          emailFrom: saved.emailFrom,
          notifyEmail: saved.notifyEmail,
        },
      });
    }

    if (action === "send_test_owner_alert") {
      const origin = new URL(request.url).origin;
      const result = await sendTestOwnerAlertEmail(origin);
      return NextResponse.json({ ok: true, result });
    }

    if (action === "check_payment_status") {
      const billCode = String(body.billCode ?? "").trim();
      const slug = String(body.slug ?? "").trim();
      const rawPlan = String(body.plan ?? "");
      const validPlan =
        rawPlan === "starter" || rawPlan === "pro" || rawPlan === "enterprise"
          ? rawPlan
          : undefined;
      const billingCycle: "monthly" | "yearly" =
        body.billingCycle === "yearly" ? "yearly" : "monthly";
      if (!billCode || !slug) {
        return NextResponse.json(
          { error: "Missing billCode or slug." },
          { status: 400 }
        );
      }
      const tp = await getToyyibPayConfig();
      if (!tp.secretKey) {
        return NextResponse.json(
          { error: "ToyyibPay is not configured." },
          { status: 400 }
        );
      }
      const baseUrl = tp.sandbox
        ? "https://dev.toyyibpay.com"
        : "https://toyyibpay.com";
      const verifyRes = await fetch(
        `${baseUrl}/index.php/api/getBillTransactions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            billCode,
            billpaymentStatus: "1",
          }).toString(),
        }
      );
      if (!verifyRes.ok) {
        return NextResponse.json(
          { error: "Failed to query ToyyibPay." },
          { status: 502 }
        );
      }
      const txns = (await verifyRes.json()) as Array<{
        billpaymentStatus?: string;
      }>;
      const paid =
        Array.isArray(txns) && txns.some((t) => t.billpaymentStatus === "1");
      if (paid) {
        await activateShopSubscription(slug, validPlan, billingCycle);
        await updatePaymentAttemptStatus(billCode, "paid", "1");
        broadcastShopUpdate(slug, "subscription_activated");
      }
      const [paymentAttempts, shops] = await Promise.all([
        listPaymentAttempts(50),
        listShops(),
      ]);
      return NextResponse.json({
        ok: true,
        paid,
        paymentAttempts,
        shops,
      });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Platform update failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
