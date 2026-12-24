import { NextResponse } from "next/server";
import { getShopAsset } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const idParam = searchParams.get("id");

    if (type !== "logo" && type !== "duitnow" && type !== "barber") {
      return new NextResponse("Invalid asset type", { status: 400 });
    }

    const barberId = idParam ? Number(idParam) : undefined;
    if (type === "barber" && (!barberId || !Number.isFinite(barberId))) {
      return new NextResponse("Missing barber id", { status: 400 });
    }

    const raw = await getShopAsset(slug, type, barberId);
    if (!raw) {
      return new NextResponse("Not found", { status: 404 });
    }

    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      return NextResponse.redirect(raw, 302);
    }

    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(raw);
    if (!match) {
      return new NextResponse("Unsupported asset format", { status: 415 });
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], "base64");
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": mime,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("Asset unavailable", { status: 404 });
  }
}
