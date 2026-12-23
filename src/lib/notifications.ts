import type { NotificationLog } from "./types";

function normalizeMalaysianPhone(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.startsWith("0")) {
    return `60${digits.slice(1)}`;
  }
  return digits;
}

export async function dispatchCustomerNotification(params: {
  phone: string;
  message: string;
}): Promise<{ channel: NotificationLog["channel"]; status: NotificationLog["status"] }> {
  const toPhone = normalizeMalaysianPhone(params.phone);
  if (!toPhone) {
    return { channel: "simulated", status: "logged" };
  }

  // 1. WhatsApp Cloud API (if configured via env)
  const waToken = process.env.WHATSAPP_TOKEN;
  const waPhoneId = process.env.WHATSAPP_PHONE_ID;
  if (waToken && waPhoneId) {
    try {
      const res = await fetch(
        `https://graph.facebook.com/v20.0/${waPhoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${waToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: toPhone,
            type: "text",
            text: { body: params.message },
          }),
        }
      );
      if (res.ok) {
        return { channel: "whatsapp_cloud", status: "sent" };
      }
    } catch {
      // Fallback to logged if network/sandbox blocks external API
    }
  }

  // 2. Twilio SMS / WhatsApp (if configured via env)
  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuth = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_FROM;
  if (twilioSid && twilioAuth && twilioFrom) {
    try {
      const creds = Buffer.from(`${twilioSid}:${twilioAuth}`).toString("base64");
      const form = new URLSearchParams({
        To: `+${toPhone}`,
        From: twilioFrom,
        Body: params.message,
      });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${creds}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        }
      );
      if (res.ok) {
        return { channel: "twilio_sms", status: "sent" };
      }
    } catch {
      // Fallback to logged
    }
  }

  return { channel: "simulated", status: "logged" };
}
