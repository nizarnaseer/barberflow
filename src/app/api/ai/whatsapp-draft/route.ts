import { NextResponse } from "next/server";
import { getShopState } from "@/lib/db";
import { DEMO_SHOP_SLUG } from "@/lib/demoGuard";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";

function buildFallbackDraft(params: {
  customerName: string;
  shopName: string;
  language: string;
  campaign: string;
  usualService: string;
  preferredBarber: string;
}): string {
  const { customerName, shopName, language, campaign, usualService, preferredBarber } =
    params;
  const serviceBit = usualService ? ` (${usualService})` : "";
  const barberBit = preferredBarber ? ` dengan ${preferredBarber}` : "";
  const barberBitEn = preferredBarber ? ` with ${preferredBarber}` : "";

  if (language === "bm") {
    if (campaign === "raya") {
      return `Assalamualaikum & Hi ${customerName}! Raya makin dekat — jom kemaskan rambut${serviceBit}${barberBit} di ${shopName} sebelum slot penuh. Scan QR atau balas mesej ini untuk pre-book slot anda!`;
    }
    if (campaign === "payday") {
      return `Hi ${customerName}! Dah gaji ni, masa untuk fresh cut${serviceBit}${barberBit} di ${shopName}. Slot hujung minggu cepat penuh — balas mesej ini untuk lock giliran anda!`;
    }
    if (campaign === "weekend") {
      return `Hi ${customerName}, hujung minggu ni nak nampak kemas? Jom singgah ${shopName} untuk ${usualService || "potongan rambut"}${barberBit}. Balas untuk pre-book terus tanpa tunggu lama!`;
    }
    return `Hi ${customerName}, dah sebulan tak nampak di ${shopName} — mesti rambut dah panjang tu! Jom datang untuk ${usualService || "fresh cut"}${barberBit}. Balas mesej ini untuk pre-book slot anda.`;
  }

  if (language === "manglish") {
    if (campaign === "raya") {
      return `Hey ${customerName}! Raya coming soon lah — better lock your ${usualService || "haircut"}${barberBitEn} at ${shopName} before full house! Reply here to pre-book your slot ya.`;
    }
    if (campaign === "payday") {
      return `Boss ${customerName}, payday already! Time to treat yourself to a fresh ${usualService || "cut"}${barberBitEn} at ${shopName}. Reply here if want to book slot, zero waiting!`;
    }
    if (campaign === "weekend") {
      return `Yo ${customerName}! Weekend plans? Drop by ${shopName} for your ${usualService || "fresh fade"}${barberBitEn}. Reply here to chope your slot first!`;
    }
    return `Hey ${customerName}, one month didn't see you at ${shopName} already — confirm hair getting long kan? Come back for ${usualService || "your usual cut"}${barberBitEn}, reply here to book slot!`;
  }

  // English
  if (campaign === "raya") {
    return `Hi ${customerName}, festive season is around the corner! Book your ${usualService || "fresh cut"}${barberBitEn} at ${shopName} early before slots fill up. Reply here to reserve your time.`;
  }
  if (campaign === "payday") {
    return `Hi ${customerName}, payday treat! Refresh your look with ${usualService || "a clean cut"}${barberBitEn} at ${shopName}. Reply to pre-book your preferred slot with zero wait.`;
  }
  if (campaign === "weekend") {
    return `Hi ${customerName}, getting ready for the weekend? ${shopName} has slots open for ${usualService || "your next haircut"}${barberBitEn}. Reply to lock in your chair!`;
  }
  return `Hi ${customerName}, we haven't seen you for a month at ${shopName} — your hair is probably ready for a trim! Come in for ${usualService || "a fresh cut"}${barberBitEn}. Reply here to pre-book.`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const slug = String(body.slug ?? "").trim();
    if (slug && slug !== DEMO_SHOP_SLUG) {
      const state = await getShopState(slug);
      const blockReason = getShopBlockReason(state.settings);
      if (blockReason !== null) {
        return NextResponse.json(
          {
            error:
              blockReason === "trial_expired"
                ? "Your 7-day free trial has expired. Please subscribe to a package to continue."
                : "Active subscription required to use AI WhatsApp Drafts.",
          },
          { status: 403 }
        );
      }
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return NextResponse.json(
          { error: "AI WhatsApp Drafts require Pro plan." },
          { status: 403 }
        );
      }
    }
    const customerName = String(body.customerName ?? "Guest").trim();
    const shopName = String(body.shopName ?? "Barbers").trim();
    const language = String(body.language ?? "manglish");
    const campaign = String(body.campaign ?? "inactive");
    const usualService = String(body.usualService ?? "").trim();
    const preferredBarber = String(body.preferredBarber ?? "").trim();

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const langLabel =
          language === "bm"
            ? "Bahasa Melayu"
            : language === "manglish"
              ? "friendly Malaysian Manglish"
              : "English";
        const prompt = `Write a short, warm, professional WhatsApp message (max 2 sentences, no hashtags) from barbershop "${shopName}" to customer "${customerName}".
Campaign: ${campaign}
Language: ${langLabel}
Usual service: ${usualService || "Haircut"}
Preferred barber: ${preferredBarber || "any barber"}
Invite them to reply or pre-book.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
            }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) {
            return NextResponse.json({ message: text, source: "gemini" });
          }
        }
      } catch {
        // Fallback below
      }
    }

    return NextResponse.json({
      message: buildFallbackDraft({
        customerName,
        shopName,
        language,
        campaign,
        usualService,
        preferredBarber,
      }),
      source: "template_engine",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to draft message";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
