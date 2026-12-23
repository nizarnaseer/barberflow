import { NextResponse } from "next/server";
import { verifyShopPin } from "@/lib/db";

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const pin = String(body.pin ?? "");
    const valid = await verifyShopPin(slug, pin);
    if (!valid) {
      return NextResponse.json({ error: "Invalid staff PIN." }, { status: 401 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Auth failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
