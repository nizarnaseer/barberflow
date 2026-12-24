import type { DailySummaryMetrics } from "./types";

function buildDeterministicSummary(
  m: DailySummaryMetrics,
  lang: "en" | "bm"
): string {
  const topBarberPartEn =
    m.topBarberName && m.topBarberRevenue > 0
      ? ` ${m.topBarberName} led the floor as top barber with ${m.topBarberCuts} cut${m.topBarberCuts === 1 ? "" : "s"} (${m.currency} ${m.topBarberRevenue.toFixed(2)}).`
      : " No barber sales were recorded yet today.";

  const topBarberPartBm =
    m.topBarberName && m.topBarberRevenue > 0
      ? ` ${m.topBarberName} mendahului sebagai barber terbaik dengan ${m.topBarberCuts} potongan (${m.currency} ${m.topBarberRevenue.toFixed(2)}).`
      : " Belum ada jualan barber direkodkan hari ini.";

  if (lang === "bm") {
    return `Ringkasan penutupan ${m.shopName} bagi ${m.dateLabel}: jumlah jualan hari ini ialah ${m.currency} ${m.totalRevenue.toFixed(2)} daripada ${m.paidCuts} potongan berbayar (${m.currency} ${m.cashRevenue.toFixed(2)} Tunai, ${m.currency} ${m.qrRevenue.toFixed(2)} DuitNow QR).${topBarberPartBm} Kedai menerima ${m.repeatCustomers} pelanggan tetap dan ${m.newCustomers} pelanggan baharu, dengan ${m.noShows} tidak hadir (no-show)${m.cancelled > 0 ? ` serta ${m.cancelled} dibatalkan` : ""}.`;
  }

  return `${m.shopName} closing summary for ${m.dateLabel}: total sales reached ${m.currency} ${m.totalRevenue.toFixed(2)} across ${m.paidCuts} paid cut${m.paidCuts === 1 ? "" : "s"} (${m.currency} ${m.cashRevenue.toFixed(2)} Cash, ${m.currency} ${m.qrRevenue.toFixed(2)} DuitNow QR).${topBarberPartEn} The shop served ${m.repeatCustomers} repeat and ${m.newCustomers} new customer${m.newCustomers === 1 ? "" : "s"}, with ${m.noShows} no-show${m.noShows === 1 ? "" : "s"}${m.cancelled > 0 ? ` and ${m.cancelled} cancelled` : ""}.`;
}

export async function generateDailyOwnerSummary(
  metrics: DailySummaryMetrics,
  lang: "en" | "bm" = "en"
): Promise<{ summary: string; source: "gemini" | "summary_engine" }> {
  const fallback = buildDeterministicSummary(metrics, lang);
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return { summary: fallback, source: "summary_engine" };
  }

  try {
    const languageLabel =
      lang === "bm" ? "Bahasa Melayu (formal & ringkas)" : "English (concise & executive)";
    const prompt = `Write exactly ONE short paragraph (3–4 sentences max, plain text, no bullet points, no emojis, no markdown) as an after-hours closing report for a barbershop owner.
Language: ${languageLabel}
Data:
- Shop: ${metrics.shopName}
- Date: ${metrics.dateLabel}
- Total Sales: ${metrics.currency} ${metrics.totalRevenue.toFixed(2)} (${metrics.paidCuts} paid cuts)
- Cash: ${metrics.currency} ${metrics.cashRevenue.toFixed(2)}
- DuitNow QR: ${metrics.currency} ${metrics.qrRevenue.toFixed(2)}
- Top Barber: ${metrics.topBarberName || "None"} (${metrics.topBarberCuts} cuts, ${metrics.currency} ${metrics.topBarberRevenue.toFixed(2)})
- Repeat Customers: ${metrics.repeatCustomers}
- New Customers: ${metrics.newCustomers}
- No-Shows: ${metrics.noShows}
- Cancelled: ${metrics.cancelled}

Include all numbers accurately and end with one brief, practical takeaway for tomorrow.`;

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
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text
        ?.replace(/\s+/g, " ")
        .trim();
      if (text) {
        return { summary: text, source: "gemini" };
      }
    }
  } catch {
    // Fallback below
  }

  return { summary: fallback, source: "summary_engine" };
}
