import {
  claimWelcomeEmailsSlot,
  getEmailConfig,
  getSaasPlans,
  getShopState,
  hasRecentPlatformAlert,
  markRenewalReminded,
  recordNotificationLog,
  recordPlatformAlert,
} from "./db";
import { dispatchCustomerNotification } from "./notifications";
import { getDaysUntilExpiry, getRenewalDueAt } from "./plans";
import type { DailySummaryMetrics } from "./types";

export interface EmailDispatchResult {
  sent: boolean;
  provider: "resend" | "simulated";
  error?: string;
}

async function sendSingleEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailDispatchResult> {
  const { apiKey, emailFrom } = await getEmailConfig();
  if (!apiKey) {
    return {
      sent: false,
      provider: "simulated",
      error: "Resend API key is not configured.",
    };
  }

  const from = emailFrom || "Barbers <noreply@barbers.com.my>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        reply_to: "barbersinfosys@gmail.com",
        subject: params.subject,
        html: params.html,
      }),
    });
    if (res.ok) {
      return { sent: true, provider: "resend" };
    }
    const errText = await res.text().catch(() => "");
    return {
      sent: false,
      provider: "simulated",
      error: `Resend HTTP ${res.status}${errText ? `: ${errText.slice(0, 140)}` : ""}`,
    };
  } catch (err) {
    return {
      sent: false,
      provider: "simulated",
      error: err instanceof Error ? err.message : "Email network error",
    };
  }
}

function wrapEmailLayout(params: {
  title: string;
  eyebrow: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}): string {
  const year = new Date().getFullYear();
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${params.title}</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F6F2;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1C1917;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;background-color:#FFFFFF;border:1px solid #E7E5E4;border-radius:12px;overflow:hidden;">
          <!-- Header -->
          <tr>
            <td style="padding:24px 28px;border-bottom:1px solid #E7E5E4;background-color:#FFFFFF;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellspacing="0" cellpadding="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:12px;">
                          <img src="https://www.barbers.com.my/apple-icon" width="36" height="36" alt="Barbers" style="display:block;border-radius:8px;border:1px solid #E7E5E4;" />
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="font-size:15px;font-weight:700;letter-spacing:-0.01em;color:#1C1917;">Barbers</div>
                          <div style="font-size:11px;color:#78716C;letter-spacing:0.04em;">www.barbers.com.my</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:6px;background-color:#F7F6F2;border:1px solid #E7E5E4;font-size:10px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#113C2D;">
                      ${params.eyebrow}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 14px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#113C2D;">
                ${params.title}
              </h1>
              ${params.bodyHtml}
              ${
                params.ctaLabel && params.ctaUrl
                  ? `<div style="margin-top:24px;">
                      <a href="${params.ctaUrl}" style="display:inline-block;background-color:#113C2D;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;padding:11px 20px;border-radius:8px;">
                        ${params.ctaLabel}
                      </a>
                    </div>`
                  : ""
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;background-color:#F7F6F2;border-top:1px solid #E7E5E4;font-size:11px;color:#78716C;line-height:1.5;">
              <div>&copy; ${year} www.barbers.com.my. All rights reserved.</div>
              <div style="margin-top:2px;">Cloud Queue, Booking &amp; Operations Platform for Barbershops</div>
              <div style="margin-top:6px;">Support: <a href="mailto:barbersinfosys@gmail.com" style="color:#113C2D;text-decoration:none;font-weight:600;">barbersinfosys@gmail.com</a></div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOnboardingEmails(params: {
  toEmail: string;
  ownerName: string;
  shopName: string;
  slug: string;
  plan: string;
  adminPin: string;
  ownerPin: string;
  origin: string;
}): Promise<{ welcome: EmailDispatchResult; details: EmailDispatchResult }> {
  const {
    toEmail,
    ownerName,
    shopName,
    slug,
    plan,
    adminPin,
    ownerPin,
    origin,
  } = params;

  const checkInUrl = `${origin}/${slug}`;
  const adminUrl = `${origin}/${slug}/admin`;
  const displayUrl = `${origin}/${slug}/display`;
  const billingUrl = `${origin}/${slug}/billing`;
  const planLabel = plan === "trial" ? "7-Day Free Trial" : plan.toUpperCase();

  // Email 1: Welcome Message
  const welcomeHtml = wrapEmailLayout({
    eyebrow: "Shop Active",
    title: `Welcome to Barbers, ${ownerName}`,
    ctaLabel: "Open Operations Console",
    ctaUrl: adminUrl,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#44403C;">
        Your barbershop page for <strong>${shopName}</strong> is now active on <strong>www.barbers.com.my</strong>.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;margin:16px 0;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;color:#44403C;">
            <div style="margin-bottom:6px;"><span style="color:#78716C;">Shop Link:</span> <strong style="color:#1C1917;font-family:monospace;">/${slug}</strong></div>
            <div><span style="color:#78716C;">Active Plan:</span> <strong style="color:#113C2D;">${planLabel}</strong></div>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;line-height:1.65;color:#57534E;">
        A separate email containing your Customer QR Check-In link, Operations Console link, TV Queue Board link, and default access PINs has been sent to this address.
      </p>
    `,
  });

  const welcome = await sendSingleEmail({
    to: toEmail,
    subject: `Welcome to Barbers — ${shopName} Account Activated`,
    html: welcomeHtml,
  });

  // Email 2: Shop Links, PINs & Password Details
  const detailsHtml = wrapEmailLayout({
    eyebrow: "Access Details",
    title: `${shopName} — Links & Access PINs`,
    ctaLabel: "Go to Operations Console",
    ctaUrl: adminUrl,
    bodyHtml: `
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#44403C;">
        Below are the direct links and default security PINs for your barbershop page. Please keep your Owner PIN confidential.
      </p>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E7E5E4;border-radius:8px;border-collapse:separate;overflow:hidden;margin-bottom:18px;">
        <tr>
          <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;color:#78716C;width:40%;">Customer QR Check-In</td>
          <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;"><a href="${checkInUrl}" style="color:#113C2D;font-weight:600;text-decoration:none;">${checkInUrl}</a></td>
        </tr>
        <tr>
          <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;color:#78716C;">Operations Console (Admin)</td>
          <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;"><a href="${adminUrl}" style="color:#113C2D;font-weight:600;text-decoration:none;">${adminUrl}</a></td>
        </tr>
        ${
          plan !== "starter"
            ? `<tr>
                <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;color:#78716C;">TV Queue Board</td>
                <td style="padding:11px 14px;border-bottom:1px solid #E7E5E4;font-size:12px;"><a href="${displayUrl}" style="color:#113C2D;font-weight:600;text-decoration:none;">${displayUrl}</a></td>
              </tr>`
            : ""
        }
        <tr>
          <td style="padding:11px 14px;font-size:12px;color:#78716C;">Billing &amp; Plan</td>
          <td style="padding:11px 14px;font-size:12px;"><a href="${billingUrl}" style="color:#113C2D;font-weight:600;text-decoration:none;">${billingUrl}</a></td>
        </tr>
      </table>

      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;">
        <tr>
          <td style="padding:16px;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#57534E;margin-bottom:10px;">
              Default Access Credentials
            </div>
            <div style="font-size:13px;color:#1C1917;margin-bottom:6px;">
              Staff Console PIN: <span style="display:inline-block;background:#FFFFFF;border:1px solid #D6D3D1;border-radius:4px;padding:2px 8px;font-family:monospace;font-weight:700;letter-spacing:0.12em;">${adminPin}</span>
            </div>
            <div style="font-size:13px;color:#1C1917;margin-bottom:10px;">
              Owner PIN (Password): <span style="display:inline-block;background:#FFFFFF;border:1px solid #D6D3D1;border-radius:4px;padding:2px 8px;font-family:monospace;font-weight:700;letter-spacing:0.12em;">${ownerPin}</span>
            </div>
            <div style="font-size:12px;color:#57534E;line-height:1.5;">
              You can change both your Staff PIN and Owner PIN anytime inside <strong>Operations Console &rarr; Settings &rarr; Shop Configuration</strong>.
            </div>
          </td>
        </tr>
      </table>
    `,
  });

  const details = await sendSingleEmail({
    to: toEmail,
    subject: `${shopName} — Shop Links, Staff PIN & Owner Password`,
    html: detailsHtml,
  });

  return { welcome, details };
}

export async function dispatchWelcomeEmailsForShop(
  slug: string,
  origin: string
): Promise<boolean> {
  const claimed = await claimWelcomeEmailsSlot(slug);
  if (!claimed) return false;

  const state = await getShopState(slug);
  const { settings } = state;
  if (!settings.email) return false;

  const emailResult = await sendOnboardingEmails({
    toEmail: settings.email,
    ownerName: settings.ownerName || settings.shopName,
    shopName: settings.shopName,
    slug: settings.slug,
    plan: settings.plan,
    adminPin: settings.adminPin,
    ownerPin: settings.ownerPin,
    origin,
  });

  await Promise.all([
    recordNotificationLog(settings.slug, {
      customerName: settings.ownerName || settings.shopName,
      customerPhone: settings.email,
      channel: "simulated",
      eventType: "prebook_confirmed",
      message: `Welcome email (${emailResult.welcome.provider}) sent to ${settings.email}`,
      status: emailResult.welcome.sent ? "sent" : "logged",
    }),
    recordNotificationLog(settings.slug, {
      customerName: settings.ownerName || settings.shopName,
      customerPhone: settings.email,
      channel: "simulated",
      eventType: "prebook_confirmed",
      message: `Workspace links & PINs email (${emailResult.details.provider}) sent to ${settings.email}`,
      status: emailResult.details.sent ? "sent" : "logged",
    }),
  ]);

  return emailResult.welcome.sent && emailResult.details.sent;
}

export async function sendSubscriptionRenewalEmail(params: {
  toEmail: string;
  ownerName: string;
  shopName: string;
  slug: string;
  planLabel: string;
  amountMyr: number;
  dueAt: number | null;
  billingUrl: string;
}): Promise<EmailDispatchResult> {
  const daysLeft = getDaysUntilExpiry(params.dueAt);
  const formattedDate = params.dueAt
    ? new Date(params.dueAt).toLocaleDateString("en-MY", {
        dateStyle: "medium",
      })
    : "soon";
  const isExpired = daysLeft !== null && daysLeft <= 0;
  const statusText = isExpired
    ? `Expired on ${formattedDate}`
    : daysLeft !== null
      ? `Due on ${formattedDate} (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`
      : `Renewal due ${formattedDate}`;

  const html = wrapEmailLayout({
    eyebrow: isExpired ? "Action Required" : "Renewal Reminder",
    title: isExpired
      ? `${params.shopName} — Subscription Expired`
      : `${params.shopName} — Subscription Renewal Reminder`,
    ctaLabel: "Renew Now via ToyyibPay (FPX & DuitNow QR)",
    ctaUrl: params.billingUrl,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#44403C;">
        Hi ${params.ownerName}, this is a quick reminder to keep your <strong>${params.shopName}</strong> barbershop on <strong>www.barbers.com.my</strong> active without interruption.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;margin:16px 0;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;color:#44403C;">
            <div style="margin-bottom:6px;"><span style="color:#78716C;">Plan:</span> <strong style="color:#1C1917;">${params.planLabel}</strong></div>
            <div style="margin-bottom:6px;"><span style="color:#78716C;">Amount:</span> <strong style="color:#113C2D;">RM ${params.amountMyr.toFixed(2)} / month</strong></div>
            <div><span style="color:#78716C;">Status:</span> <strong style="color:${isExpired ? "#BE123C" : "#B45309"};">${statusText}</strong></div>
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#57534E;">
        Tap the button below to renew securely with Malaysian FPX online banking or DuitNow QR via ToyyibPay.
      </p>
    `,
  });

  return sendSingleEmail({
    to: params.toEmail,
    subject: isExpired
      ? `Action Required: ${params.shopName} Barbers subscription expired`
      : `Renewal Reminder: ${params.shopName} (${params.planLabel}) — ${statusText}`,
    html,
  });
}

export async function dispatchRenewalReminderForShop(
  slug: string,
  origin: string
): Promise<{
  slug: string;
  shopName: string;
  emailSent: boolean;
  smsSent: boolean;
  emailError?: string;
}> {
  const [state, plans] = await Promise.all([
    getShopState(slug),
    getSaasPlans(),
  ]);
  const { settings } = state;
  if (settings.plan === "lifetime") {
    return {
      slug,
      shopName: settings.shopName,
      emailSent: false,
      smsSent: false,
      emailError: "Shop is on Lifetime Pro — renewal reminders are disabled.",
    };
  }
  const targetPlan = settings.plan === "trial" ? "pro" : settings.plan;
  const planObj = plans.find((p) => p.id === targetPlan);
  const amountMyr =
    planObj?.priceMyr ??
    (targetPlan === "enterprise" ? 199 : targetPlan === "starter" ? 49 : 99);
  const planLabel =
    settings.plan === "trial"
      ? "7-Day Trial → PRO"
      : targetPlan.toUpperCase();
  const dueAt = getRenewalDueAt(settings);
  const daysLeft = getDaysUntilExpiry(dueAt);
  const billingUrl =
    settings.plan === "trial"
      ? `${origin}/${slug}/billing?upgrade=pro`
      : `${origin}/${slug}/billing`;

  let emailSent = false;
  let emailError: string | undefined;
  if (settings.email) {
    const emailRes = await sendSubscriptionRenewalEmail({
      toEmail: settings.email,
      ownerName: settings.ownerName || settings.shopName,
      shopName: settings.shopName,
      slug: settings.slug,
      planLabel,
      amountMyr,
      dueAt,
      billingUrl,
    });
    emailSent = emailRes.sent;
    emailError = emailRes.error;
  } else {
    emailError = "No owner email saved for this shop.";
  }

  let smsSent = false;
  const duePhrase =
    dueAt && daysLeft !== null
      ? daysLeft <= 0
        ? "has expired"
        : `renews in ${daysLeft} day${daysLeft === 1 ? "" : "s"}`
      : "is due for renewal";
  const smsMsg = `Hi ${settings.ownerName || settings.shopName}, your Barbers ${planLabel} plan for ${settings.shopName} ${duePhrase} (RM ${amountMyr.toFixed(2)}/mo). Renew via ToyyibPay (FPX & DuitNow QR): ${billingUrl}`;

  if (settings.phone) {
    const smsRes = await dispatchCustomerNotification({
      phone: settings.phone,
      message: smsMsg,
    });
    smsSent = smsRes.status === "sent";
  }

  await recordNotificationLog(slug, {
    customerName: settings.ownerName || settings.shopName,
    customerPhone: settings.email || settings.phone || slug,
    channel: "simulated",
    eventType: "subscription_renewal",
    message: `ToyyibPay renewal reminder (${planLabel}, RM ${amountMyr.toFixed(2)}) — email: ${emailSent ? "sent" : "failed"}${emailError ? ` (${emailError})` : ""}, sms: ${smsSent ? "sent" : "logged"}`,
    status: emailSent || smsSent ? "sent" : "logged",
  });

  if (emailSent || smsSent) {
    await markRenewalReminded(slug, Date.now());
  }

  return {
    slug,
    shopName: settings.shopName,
    emailSent,
    smsSent,
    emailError,
  };
}

export async function sendDailySummaryEmail(params: {
  slug: string;
  to: string;
  shopName: string;
  dateLabel: string;
  summary: string;
  metrics: DailySummaryMetrics;
  origin: string;
}): Promise<EmailDispatchResult> {
  const { slug, to, shopName, dateLabel, summary, metrics, origin } = params;
  const topLine =
    metrics.topBarberName && metrics.topBarberRevenue > 0
      ? `${metrics.topBarberName} (${metrics.currency} ${metrics.topBarberRevenue.toFixed(2)})`
      : "—";

  const bodyHtml = `
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#292524;">
      ${summary}
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:8px 8px;margin:0 -8px;">
      <tr>
        <td width="50%" style="background:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;padding:12px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;font-weight:600;">Total Sales</div>
          <div style="margin-top:4px;font-size:18px;font-weight:700;color:#113C2D;">${metrics.currency} ${metrics.totalRevenue.toFixed(2)}</div>
          <div style="margin-top:2px;font-size:11px;color:#57534E;">${metrics.paidCuts} paid cuts</div>
        </td>
        <td width="50%" style="background:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;padding:12px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;font-weight:600;">Cash / DuitNow QR</div>
          <div style="margin-top:4px;font-size:14px;font-weight:700;color:#1C1917;">${metrics.currency} ${metrics.cashRevenue.toFixed(2)} / ${metrics.currency} ${metrics.qrRevenue.toFixed(2)}</div>
          <div style="margin-top:2px;font-size:11px;color:#57534E;">Direct to shop</div>
        </td>
      </tr>
      <tr>
        <td width="50%" style="background:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;padding:12px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;font-weight:600;">Top Barber</div>
          <div style="margin-top:4px;font-size:13px;font-weight:700;color:#1C1917;">${topLine}</div>
        </td>
        <td width="50%" style="background:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;padding:12px;">
          <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#78716C;font-weight:600;">Customers / No-Shows</div>
          <div style="margin-top:4px;font-size:13px;font-weight:700;color:#1C1917;">${metrics.repeatCustomers} repeat · ${metrics.newCustomers} new · ${metrics.noShows} no-show</div>
        </td>
      </tr>
    </table>
  `;

  const html = wrapEmailLayout({
    title: `${shopName} — Daily Closing Summary`,
    eyebrow: dateLabel,
    bodyHtml,
    ctaLabel: "Open Owner Sales Console",
    ctaUrl: `${origin}/${slug}/admin`,
  });

  return sendSingleEmail({
    to,
    subject: `${shopName} Daily Closing Summary — ${dateLabel}`,
    html,
  });
}

export type OwnerPlanEventType =
  | "free_trial"
  | "paid_activated"
  | "paid_pending"
  | "enterprise_branch";

export async function notifyPlatformOwnerPlanEvent(params: {
  eventType: OwnerPlanEventType;
  shopSlug: string;
  shopName: string;
  plan: string;
  billingCycle?: "monthly" | "yearly";
  amountMyr?: number;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  ssmNumber?: string;
  origin: string;
}): Promise<EmailDispatchResult> {
  const duplicate = await hasRecentPlatformAlert(
    params.shopSlug,
    params.eventType,
    params.plan,
    60_000
  );
  if (duplicate) {
    return { sent: false, provider: "simulated" };
  }

  const { notifyEmail } = await getEmailConfig();
  const planUpper = params.plan.toUpperCase();
  const cycleLabel =
    params.billingCycle === "yearly"
      ? "Yearly (365 days)"
      : params.billingCycle === "monthly"
        ? "Monthly (30 days)"
        : params.plan === "trial"
          ? "7-Day Free Trial"
          : "";
  const amountNum = Number(params.amountMyr ?? 0) || 0;
  const amountText =
    params.eventType === "free_trial"
      ? "RM 0.00 (Free Trial)"
      : params.eventType === "enterprise_branch"
        ? "RM 0.00 (Included in Enterprise)"
        : `RM ${amountNum.toFixed(2)}`;

  const meta =
    params.eventType === "free_trial"
      ? {
          eyebrow: "New 7-Day Trial",
          subject: `New Free Trial: ${params.shopName} (/${params.shopSlug})`,
          title: `New 7-Day Free Trial Signup`,
          statusColor: "#047857",
        }
      : params.eventType === "paid_activated"
        ? {
            eyebrow: "Paid Plan Activated",
            subject: `New Payment: ${params.shopName} — ${planUpper} (${amountText})`,
            title: `Plan Activated — ${planUpper}`,
            statusColor: "#113C2D",
          }
        : params.eventType === "enterprise_branch"
          ? {
              eyebrow: "New Branch Added",
              subject: `New Enterprise Branch: ${params.shopName} (/${params.shopSlug})`,
              title: `New Enterprise Branch Created`,
              statusColor: "#0369A1",
            }
          : {
              eyebrow: "Pending Checkout",
              subject: `New Pending Signup: ${params.shopName} — ${planUpper}`,
              title: `New Barbershop Pending Payment`,
              statusColor: "#B45309",
            };

  const waDigits = (params.ownerPhone ?? "").replace(/[^0-9]/g, "");
  const waNumber = waDigits.startsWith("0") ? `6${waDigits}` : waDigits;
  const waLink = waNumber
    ? `https://wa.me/${waNumber}`
    : "";

  const bodyHtml = `
    <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#44403C;">
      A barbershop just completed a plan action on <strong>www.barbers.com.my</strong>.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F7F6F2;border:1px solid #E7E5E4;border-radius:8px;margin:14px 0;">
      <tr>
        <td style="padding:16px;font-size:13px;line-height:1.7;color:#1C1917;">
          <div><span style="color:#78716C;">Shop:</span> <strong>${params.shopName}</strong> (<span style="font-family:monospace;">/${params.shopSlug}</span>)</div>
          <div><span style="color:#78716C;">Plan:</span> <strong style="color:${meta.statusColor};">${planUpper}</strong>${cycleLabel ? ` &middot; ${cycleLabel}` : ""}</div>
          <div><span style="color:#78716C;">Amount:</span> <strong>${amountText}</strong></div>
          ${params.ssmNumber ? `<div><span style="color:#78716C;">SSM:</span> <span style="font-family:monospace;">${params.ssmNumber}</span></div>` : ""}
          ${params.ownerName ? `<div><span style="color:#78716C;">Owner:</span> ${params.ownerName}</div>` : ""}
          ${params.ownerEmail ? `<div><span style="color:#78716C;">Email:</span> <a href="mailto:${params.ownerEmail}" style="color:#113C2D;">${params.ownerEmail}</a></div>` : ""}
          ${
            params.ownerPhone
              ? `<div><span style="color:#78716C;">Phone:</span> ${params.ownerPhone}${waLink ? ` &middot; <a href="${waLink}" style="color:#047857;font-weight:600;">Chat on WhatsApp</a>` : ""}</div>`
              : ""
          }
        </td>
      </tr>
    </table>
  `;

  const html = wrapEmailLayout({
    eyebrow: meta.eyebrow,
    title: meta.title,
    bodyHtml,
    ctaLabel: "Open Platform Admin",
    ctaUrl: `${params.origin}/admin`,
  });

  const result = notifyEmail
    ? await sendSingleEmail({ to: notifyEmail, subject: meta.subject, html })
    : { sent: false, provider: "simulated" as const };

  await recordPlatformAlert({
    eventType: params.eventType,
    shopSlug: params.shopSlug,
    shopName: params.shopName,
    plan: params.plan,
    billingCycle: params.billingCycle ?? "",
    amountMyr: amountNum,
    ownerName: params.ownerName ?? "",
    ownerEmail: params.ownerEmail ?? "",
    ownerPhone: params.ownerPhone ?? "",
    emailSent: result.sent,
  });

  return result;
}

export async function sendTestOwnerAlertEmail(
  origin: string
): Promise<EmailDispatchResult & { notifyEmail: string }> {
  const { notifyEmail } = await getEmailConfig();
  const html = wrapEmailLayout({
    eyebrow: "Test Notification",
    title: "Owner Alerts Are Working",
    bodyHtml: `
      <p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#44403C;">
        This is a test notification from <strong>www.barbers.com.my/admin</strong>.
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#57534E;">
        You will receive an email at <strong>${notifyEmail}</strong> whenever a barbershop starts a 7-day free trial, submits a pending plan signup, adds an Enterprise branch, or completes a ToyyibPay payment.
      </p>
    `,
    ctaLabel: "Open Platform Admin",
    ctaUrl: `${origin}/admin`,
  });

  const res = await sendSingleEmail({
    to: notifyEmail,
    subject: "Barbers Test Alert — Owner Notifications Active",
    html,
  });
  return { ...res, notifyEmail };
}
