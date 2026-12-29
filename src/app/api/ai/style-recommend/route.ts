import { NextResponse } from "next/server";
import { getShopState } from "@/lib/db";
import { DEMO_SHOP_SLUG } from "@/lib/demoGuard";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";

interface StyleSuggestion {
  title: string;
  beard: string;
  reason: string;
  barberNote: string;
  imageUrl?: string;
}

function pickStyleImageUrl(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("buzz")) return "/styles/buzz-skin-fade.jpg";
  if (t.includes("two-block") || t.includes("two block") || t.includes("nape")) {
    return "/styles/two-block.jpg";
  }
  if (t.includes("side part") || t.includes("ivy") || t.includes("executive")) {
    return "/styles/side-part-fade.jpg";
  }
  if (t.includes("quiff") || t.includes("pompadour") || t.includes("faux hawk")) {
    return "/styles/quiff-pompadour.jpg";
  }
  if (
    t.includes("curly") ||
    t.includes("wavy") ||
    t.includes("wave") ||
    t.includes("mullet") ||
    t.includes("burst")
  ) {
    return "/styles/curly-wavy-fade.jpg";
  }
  return "/styles/textured-crop.jpg";
}

function getCuratedSuggestions(
  faceShape: string,
  hairType: string
): StyleSuggestion[] {
  const face = faceShape.toLowerCase();
  const hair = hairType.toLowerCase();

  if (hair.includes("reced") || hair.includes("thin")) {
    return [
      {
        title: "Textured French Crop + Low Taper",
        beard: "Short Boxed Stubble (3mm)",
        reason:
          "Forward fringe texture softens the hairline while a clean low taper sharpens the sides.",
        barberNote: "French Crop w/ forward texture, low taper fade, 3mm stubble",
      },
      {
        title: "Buzz Cut + High Skin Fade",
        beard: "Sharp Line-Up + Light Beard",
        reason:
          "Creates a crisp, intentional silhouette that reduces contrast on thinning areas.",
        barberNote: "#2 buzz top, high skin fade, sharp hairline & beard line-up",
      },
      {
        title: "Short Ivy League + Tapered Sides",
        beard: "Clean Shave or 2mm Designer Stubble",
        reason:
          "Keeps length neat and structured on top without looking weighed down.",
        barberNote: "Short Ivy League, scissor-over-comb taper, natural finish",
      },
    ];
  }

  if (face.includes("round")) {
    return [
      {
        title: "Mid Skin Fade + Textured Quiff",
        beard: "Angular Cheek-Line Beard Trim",
        reason:
          "Adds vertical height on top and tightens the sides to elongate a rounder face.",
        barberNote: "Mid skin fade, textured quiff w/ height on crown, sharp beard line",
      },
      {
        title: "High Taper Fade + Faux Hawk",
        beard: "Pointed Chin Stubble",
        reason:
          "Draws the eye upward and adds strong angles around the jawline.",
        barberNote: "High taper fade, textured faux hawk, angular beard trim",
      },
      {
        title: "Pompadour + Low Drop Fade",
        beard: "Neat Trimmed Goatee / Stubble",
        reason:
          "Structured volume up top balances fullness at the cheeks.",
        barberNote: "Classic pompadour volume, low drop fade, clean neck taper",
      },
    ];
  }

  if (hair.includes("wavy") || hair.includes("curly")) {
    return [
      {
        title: "Mid Taper Fade + Curly/Wavy Crop",
        beard: "Natural Fade-In Beard",
        reason:
          "Lets natural curls/waves shine on top while keeping temples and neck razor-clean.",
        barberNote: "Mid taper fade, keep natural wave/curl length on top, beard blend",
      },
      {
        title: "Burst Fade + Textured Mullet / Flow",
        beard: "Light 3mm Stubble",
        reason:
          "Frames natural texture around the ear with modern movement at the back.",
        barberNote: "Burst fade around ear, textured wavy top & back flow",
      },
      {
        title: "Low Drop Fade + Side-Swept Waves",
        beard: "Clean Cheek Line Trim",
        reason:
          "Easy daily styling that works with your natural wave pattern.",
        barberNote: "Low drop fade, scissor-textured wavy top, clean beard line-up",
      },
    ];
  }

  return [
    {
      title: "Mid Taper Fade + Textured Crop",
      beard: "Clean Boxed Beard Trim",
      reason:
        "Balanced, versatile cut that stays sharp from the office to the weekend.",
      barberNote: "Mid taper fade, textured crop on top, clean boxed beard trim",
    },
    {
      title: "Executive Side Part + Low Fade",
      beard: "Clean Shave or 2mm Stubble",
      reason:
        "Timeless structured silhouette that highlights your jawline.",
      barberNote: "Classic side part, low fade sides, razor-clean neck & sideburns",
    },
    {
      title: "Two-Block Cut + Tapered Nape",
      beard: "Clean Shave",
      reason:
        "Lightweight layered top with neat tapered sides for effortless styling.",
      barberNote: "Two-block layered top, clean tapered nape & around ears",
    },
  ];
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
                : "Active subscription required to use AI Style Recommender.",
          },
          { status: 403 }
        );
      }
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return NextResponse.json(
          { error: "AI Style Recommender requires Pro plan." },
          { status: 403 }
        );
      }
    }
    const faceShape = String(body.faceShape ?? "Oval").trim();
    const hairType = String(body.hairType ?? "Straight").trim();
    const imageDataUrl = String(body.imageDataUrl ?? "");

    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey) {
      try {
        const parts: Array<Record<string, unknown>> = [
          {
            text: `You are a master barber stylist in Malaysia. Recommend 3 modern, practical haircut + beard combinations for a client with faceShape="${faceShape}" and hairType="${hairType}".
Return ONLY valid JSON array of 3 objects with keys: title, beard, reason, barberNote (concise 8-12 word instruction for the barber).`,
          },
        ];

        const match = imageDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inline_data: {
              mime_type: match[1],
              data: match[2],
            },
          });
        }

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ text?: string }> };
            }>;
          };
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (rawText) {
            const parsed = JSON.parse(rawText) as StyleSuggestion[];
            if (Array.isArray(parsed) && parsed.length > 0) {
              return NextResponse.json({
                source: "gemini",
                suggestions: parsed.slice(0, 3).map((item) => ({
                  ...item,
                  imageUrl: pickStyleImageUrl(item.title ?? ""),
                })),
              });
            }
          }
        }
      } catch {
        // Fallback to curated AI stylist rules below
      }
    }

    return NextResponse.json({
      source: "stylist_engine",
      suggestions: getCuratedSuggestions(faceShape, hairType).map((item) => ({
        ...item,
        imageUrl: pickStyleImageUrl(item.title),
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to recommend styles";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
