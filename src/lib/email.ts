import {
  claimWelcomeEmailsSlot,
  getEmailConfig,
  getShopState,
  recordNotificationLog,
} from "./db";

export interface EmailDispatchResult {
  sent: boolean;
  provider: "resend" | "simulated";
}

async function sendSingleEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailDispatchResult> {
  const { apiKey, emailFrom } = await getEmailConfig();
  if (!apiKey) {
    return { sent: false, provider: "simulated" };
  }

  const from = emailFrom || "Barbers <onboarding@resend.dev>";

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
        subject: params.subject,
        html: params.html,
      }),
    });
    if (res.ok) {
      return { sent: true, provider: "resend" };
    }
  } catch {
    // Fallback to simulated if network fails
  }
  return { sent: false, provider: "simulated" };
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

  const checkInUrl = `${origin}/s/${slug}`;
  const adminUrl = `${origin}/s/${slug}/admin`;
  const displayUrl = `${origin}/s/${slug}/display`;
  const billingUrl = `${origin}/s/${slug}/billing`;

  // Email 1: Welcome Message
  const welcome = await sendSingleEmail({
    to: toEmail,
    subject: `Welcome to Barbers (barbers.com.my) — ${shopName} is ready!`,
    html: `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#1c1917;line-height:1.6">
        <h2 style="color:#113C2D;margin-bottom:8px">Welcome to Barbers, ${ownerName}!</h2>
        <p>Thank you for registering <strong>${shopName}</strong> on <strong>barbers.com.my</strong>.</p>
        <p>Your workspace (<strong>/s/${slug}</strong>) is now set up on the <strong>${plan.toUpperCase()}</strong> plan. We have sent a second email with all your workspace links, Staff PIN, and Owner PIN.</p>
        <p style="margin-top:20px;font-size:13px;color:#57534e">— Team Barbers (barbers.com.my)</p>
      </div>
    `,
  });

  // Email 2: Workspace Links, PINs & Password Details
  const details = await sendSingleEmail({
    to: toEmail,
    subject: `${shopName} — Your Links, Console PIN & Owner Password`,
    html: `
      <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#1c1917;line-height:1.6">
        <h2 style="color:#113C2D;margin-bottom:8px">${shopName} — Workspace Access Details</h2>
        <p>Keep these links and PINs safe for your shop:</p>
        <ul style="padding-left:18px">
          <li><strong>Customer QR Check-In Link:</strong> <a href="${checkInUrl}">${checkInUrl}</a></li>
          <li><strong>Operations Console (Admin) Link:</strong> <a href="${adminUrl}">${adminUrl}</a></li>
          <li><strong>TV Queue Board Link:</strong> <a href="${displayUrl}">${displayUrl}</a></li>
          <li><strong>Billing / Plan Upgrade Link:</strong> <a href="${billingUrl}">${billingUrl}</a></li>
        </ul>
        <div style="background:#f7f6f2;border:1px solid #e7e5e4;border-radius:8px;padding:14px;margin:16px 0">
          <div><strong>Staff Console PIN:</strong> <code>${adminPin}</code></div>
          <div style="margin-top:6px"><strong>Owner PIN (Password):</strong> <code>${ownerPin}</code></div>
          <p style="margin:8px 0 0;font-size:12px;color:#57534e">
            Note: You can change both your Staff PIN and Owner PIN anytime inside <strong>Operations Console → Settings → Shop Configuration</strong>.
          </p>
        </div>
      </div>
    `,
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
