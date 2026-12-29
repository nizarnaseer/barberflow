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

const STYLE_IMAGE_POOL = [
  "/styles/textured-crop.jpg",
  "/styles/quiff-pompadour.jpg",
  "/styles/side-part-fade.jpg",
  "/styles/two-block.jpg",
  "/styles/curly-wavy-fade.jpg",
  "/styles/buzz-skin-fade.jpg",
];

function pickStyleImageUrl(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("buzz") || t.includes("crew")) {
    return "/styles/buzz-skin-fade.jpg";
  }
  if (t.includes("two-block") || t.includes("two block") || t.includes("nape")) {
    return "/styles/two-block.jpg";
  }
  if (
    t.includes("side part") ||
    t.includes("ivy") ||
    t.includes("executive") ||
    t.includes("slick")
  ) {
    return "/styles/side-part-fade.jpg";
  }
  if (
    t.includes("quiff") ||
    t.includes("pompadour") ||
    t.includes("faux hawk") ||
    t.includes("spiky")
  ) {
    return "/styles/quiff-pompadour.jpg";
  }
  if (
    t.includes("curly") ||
    t.includes("wavy") ||
    t.includes("wave") ||
    t.includes("mullet") ||
    t.includes("burst") ||
    t.includes("flow") ||
    t.includes("curtain")
  ) {
    return "/styles/curly-wavy-fade.jpg";
  }
  return "/styles/textured-crop.jpg";
}

function assignUniqueStyleImages(items: StyleSuggestion[]): StyleSuggestion[] {
  const used = new Set<string>();
  return items.map((item) => {
    const preferred = pickStyleImageUrl(item.title ?? "");
    let chosen = preferred;
    if (used.has(chosen)) {
      const nextAvailable = STYLE_IMAGE_POOL.find((url) => !used.has(url));
      if (nextAvailable) chosen = nextAvailable;
    }
    used.add(chosen);
    return { ...item, imageUrl: chosen };
  });
}

function getCuratedSuggestions(
  faceShape: string,
  hairType: string
): StyleSuggestion[] {
  const face = faceShape.toLowerCase();
  const hair = hairType.toLowerCase();
  const isWavyOrCurly = hair.includes("wavy") || hair.includes("curly");
  const isThinning = hair.includes("reced") || hair.includes("thin");
  const isThick = hair.includes("thick");

  if (isThinning) {
    if (face.includes("round")) {
      return [
        {
          title: "Buzz Cut + High Skin Fade",
          beard: "Angular Chin Beard (4mm)",
          reason:
            "Tight high fade sharpens a rounder jawline while keeping thinning areas uniform.",
          barberNote: "#2 buzz top, high skin fade, angular chin beard line-up",
        },
        {
          title: "Short Textured Crop + Mid Fade",
          beard: "Sharp Cheek-Line Stubble",
          reason:
            "Light forward texture adds subtle height without exposing crown thinning.",
          barberNote: "Short textured crop, mid fade, sharp beard line-up",
        },
        {
          title: "Short Ivy League + Tapered Sides",
          beard: "3mm Boxed Stubble",
          reason:
            "Clean, structured crown keeps proportions balanced for rounder faces.",
          barberNote: "Short Ivy League, tapered sides, 3mm boxed stubble",
        },
      ];
    }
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

  if (face.includes("square")) {
    return [
      {
        title: isWavyOrCurly
          ? "Curly / Wavy Crop + Mid Taper Fade"
          : "Soft Textured Quiff + Low Drop Fade",
        beard: "Rounded Short Beard (4mm)",
        reason:
          "Adds soft movement on top to complement a strong, angular square jawline without looking boxy.",
        barberNote: isWavyOrCurly
          ? "Mid taper fade, natural curly crop top, rounded 4mm beard"
          : "Soft textured quiff, low drop fade, rounded 4mm beard",
      },
      {
        title: "Buzz Cut + High Skin Fade",
        beard: "Clean Razor Line-Up + Stubble",
        reason:
          "Highlights strong cheekbones and jawline with ultra-clean, masculine symmetry.",
        barberNote: "#3 buzz top, high skin fade, crisp hairline & stubble line-up",
      },
      {
        title: "Executive Side Part + Scissor Taper",
        beard: "Clean Shave or 2mm Stubble",
        reason:
          "Classic side-parted structure keeps the silhouette sharp and proportional on a square face.",
        barberNote: "Side part with scissor taper, natural neck, 2mm stubble",
      },
      {
        title: "Wavy Brush-Up + Mid Taper",
        beard: "Trimmed Chin Stubble (3mm)",
        reason:
          "Adds controlled height and natural texture to soften strong corners of a square jaw.",
        barberNote: "Mid taper fade, wavy brush-up top, 3mm chin stubble",
      },
      {
        title: "Textured French Crop + Mid Fade",
        beard: "Rounded 4mm Beard",
        reason:
          "Clean forward texture keeps the forehead sharp while balancing a broad jawline.",
        barberNote: "Textured French crop, mid fade, rounded 4mm beard",
      },
      {
        title: "Two-Block Layered Top + Tapered Nape",
        beard: "Clean Shave",
        reason:
          "Soft layered movement contrasts nicely with structured square cheekbones.",
        barberNote: "Two-block layered top, tapered nape, clean shave",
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
        title: isWavyOrCurly
          ? "Burst Fade + Curly High Top Flow"
          : "High Taper Fade + Textured Crop",
        beard: "Pointed Chin Stubble",
        reason:
          "Draws the eye upward and creates strong vertical angles around the jawline.",
        barberNote: isWavyOrCurly
          ? "Burst fade, curly volume on top, pointed chin stubble"
          : "High taper fade, textured crop w/ height, angular beard trim",
      },
      {
        title: "Hard Side Part + High Temple Fade",
        beard: "Sharp Razor Cheek-Line Beard",
        reason:
          "Creates crisp diagonal lines that slim down fuller cheeks.",
        barberNote: "Hard side part, high temple fade, sharp razor beard line",
      },
      {
        title: "Two-Block + Elongated Fringe",
        beard: "Trimmed Chin Goatee",
        reason:
          "Vertical temple lines frame fuller cheeks for a slimmer look.",
        barberNote: "Two-block cut, elongated front fringe, trimmed goatee",
      },
      {
        title: "High & Tight Crew Cut + Skin Fade",
        beard: "Angular 3mm Chin Beard",
        reason:
          "Ultra-tight sides remove horizontal bulk from rounder faces.",
        barberNote: "High and tight crew cut, skin fade, angular 3mm beard",
      },
      {
        title: "Curly High Top + Mid Drop Fade",
        beard: "Neat Cheek-Line Stubble",
        reason:
          "Natural height on top lengthens facial proportions cleanly.",
        barberNote: "Curly high top volume, mid drop fade, neat stubble",
      },
    ];
  }

  if (face.includes("heart")) {
    return [
      {
        title: isWavyOrCurly
          ? "Side-Swept Wavy Layers + Low Taper"
          : "Two-Block Cut + Soft Side-Swept Fringe",
        beard: "Full Boxed Beard (6mm) to Balance Chin",
        reason:
          "Softens a wider forehead while a fuller chin beard adds strength to a narrower jawline.",
        barberNote: isWavyOrCurly
          ? "Low taper, side-swept wavy layers, 6mm full boxed beard"
          : "Two-block layered top, soft fringe, 6mm boxed beard",
      },
      {
        title: "Textured French Crop + Mid Taper",
        beard: "Short Full Beard (5mm)",
        reason:
          "Forward fringe narrows the forehead visually while keeping temples clean.",
        barberNote: "Textured French crop, mid taper, 5mm full beard",
      },
      {
        title: "Short Ivy League + Scissor Sides",
        beard: "Trimmed Chin-Focused Beard",
        reason:
          "Balanced side length avoids making the top look overly wide.",
        barberNote: "Short Ivy League, scissor-tapered sides, chin-focused beard",
      },
      {
        title: "Wavy Curtain Fringe + Low Taper",
        beard: "Natural 4mm Chin Beard",
        reason:
          "Parted fringe breaks up forehead width and frames cheekbones cleanly.",
        barberNote: "Curtain fringe, low taper sides, 4mm chin beard",
      },
      {
        title: "Low Quiff + Natural Tapered Sides",
        beard: "Full Chin Beard (5mm)",
        reason:
          "Controlled volume avoids top-heaviness while balancing a tapered chin.",
        barberNote: "Low quiff, natural tapered sides, 5mm chin beard",
      },
      {
        title: "Classic Crew Cut + Low Taper",
        beard: "Full Boxed Beard (6mm)",
        reason:
          "Clean short top paired with a fuller beard adds lower-face balance.",
        barberNote: "Classic crew cut, low taper, 6mm full boxed beard",
      },
    ];
  }

  if (face.includes("diamond")) {
    return [
      {
        title: isWavyOrCurly
          ? "Curly Fringe + Low Taper Fade"
          : "Textured Fringe Crop + Low Taper",
        beard: "Light 3mm Stubble",
        reason:
          "Adds width across a narrower forehead and softens prominent cheekbones.",
        barberNote: isWavyOrCurly
          ? "Low taper fade, curly forward fringe, 3mm light stubble"
          : "Textured fringe crop, low taper, 3mm light stubble",
      },
      {
        title: "Two-Block Cut + Tapered Nape",
        beard: "Clean Shave or Light Chin Stubble",
        reason:
          "Layered volume around the temples balances high cheekbones cleanly.",
        barberNote: "Two-block layered top, temple fullness, tapered nape",
      },
      {
        title: "Classic Crew Cut + Mid Fade",
        beard: "Neat Trimmed Beard (4mm)",
        reason:
          "Frames the face with clean proportions without exaggerating cheek width.",
        barberNote: "Crew cut w/ textured front, mid fade, 4mm trimmed beard",
      },
      {
        title: "Soft Quiff + Scissor-Over-Comb Sides",
        beard: "Light Boxed Stubble (3mm)",
        reason:
          "Fullness at the temples and crown harmonizes with diamond angles.",
        barberNote: "Soft quiff, scissor-over-comb sides, 3mm boxed stubble",
      },
      {
        title: "Executive Side Part + Temple Taper",
        beard: "Clean Shave",
        reason:
          "Structured side part adds subtle width across the upper forehead.",
        barberNote: "Executive side part, temple taper, clean shave",
      },
      {
        title: "Wavy Messy Fringe + Low Drop Fade",
        beard: "3mm Designer Stubble",
        reason:
          "Softens sharp cheekbone angles with natural movement.",
        barberNote: "Wavy messy fringe, low drop fade, 3mm stubble",
      },
    ];
  }

  // Oval (Balanced) + Hair Type modifiers
  if (isWavyOrCurly) {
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
      {
        title: "Curly Two-Block + Tapered Nape",
        beard: "Clean Shave",
        reason:
          "Balanced modern silhouette showing natural curl definition on top.",
        barberNote: "Curly two-block top, tapered nape & around ears",
      },
      {
        title: "Wavy Quiff + Mid Skin Fade",
        beard: "Short Boxed Beard (4mm)",
        reason:
          "Combines natural wave volume with crisp faded sides.",
        barberNote: "Wavy quiff, mid skin fade, 4mm boxed beard",
      },
      {
        title: "Short Curly Buzz + Temple Fade",
        beard: "Sharp Line-Up + 3mm Stubble",
        reason:
          "Low-maintenance clean cut for thick curls on an oval face.",
        barberNote: "Short curly buzz, temple fade, sharp hairline & 3mm stubble",
      },
    ];
  }

  return [
    {
      title: isThick
        ? "High Taper Fade + Textured Crop (Point-Cut)"
        : "Mid Taper Fade + Textured Crop",
      beard: "Clean Boxed Beard Trim",
      reason: isThick
        ? "Point-cutting removes bulk on thick hair while keeping a sharp, balanced oval silhouette."
        : "Balanced, versatile cut that stays sharp from the office to the weekend.",
      barberNote: isThick
        ? "High taper fade, point-cut textured crop to remove bulk, boxed beard"
        : "Mid taper fade, textured crop on top, clean boxed beard trim",
    },
    {
      title: "Executive Side Part + Low Fade",
      beard: "Clean Shave or 2mm Stubble",
      reason:
        "Timeless structured silhouette that highlights balanced oval proportions.",
      barberNote: "Classic side part, low fade sides, razor-clean neck & sideburns",
    },
    {
      title: "Two-Block Cut + Tapered Nape",
      beard: "Clean Shave",
      reason:
        "Lightweight layered top with neat tapered sides for effortless styling.",
      barberNote: "Two-block layered top, clean tapered nape & around ears",
    },
    {
      title: "Classic Pompadour + Low Drop Fade",
      beard: "2mm Designer Stubble",
      reason:
        "Clean volume on top suits symmetrical oval proportions effortlessly.",
      barberNote: "Classic pompadour, low drop fade, 2mm designer stubble",
    },
    {
      title: "Buzz Cut + Mid Skin Fade",
      beard: "Sharp Razor Line-Up",
      reason:
        "Ultra-clean minimalist cut that looks sharp on symmetrical oval faces.",
      barberNote: "#3 buzz cut, mid skin fade, sharp hairline & beard line-up",
    },
    {
      title: "Wavy Textured Flow + Low Taper",
      beard: "Light 3mm Stubble",
      reason:
        "Effortless medium length with clean edges around the ears and neck.",
      barberNote: "Medium textured flow, low taper around ears, 3mm stubble",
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
            text: `You are a master barber stylist. Recommend 6 distinct, practical haircut + beard combinations tailored specifically for faceShape="${faceShape}" and hairType="${hairType}".
Return ONLY valid JSON array of 6 objects with keys: title, beard, reason, barberNote (concise 8-12 word instruction for the barber).`,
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
                suggestions: assignUniqueStyleImages(parsed.slice(0, 6)),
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
      suggestions: assignUniqueStyleImages(
        getCuratedSuggestions(faceShape, hairType)
      ),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to recommend styles";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
