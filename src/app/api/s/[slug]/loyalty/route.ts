import { NextResponse } from "next/server";
import {
  getCustomerLoyaltyStatus,
  getCustomerReturningProfile,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone") ?? "";
    const [status, returningProfile] = await Promise.all([
      getCustomerLoyaltyStatus(slug, phone),
      getCustomerReturningProfile(slug, phone),
    ]);
    return NextResponse.json(
      { ...status, returningProfile },
      {
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to check loyalty card.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
