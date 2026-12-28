import { NextResponse } from "next/server";
import { createEnterpriseBranch, getShopState } from "@/lib/db";
import {
  dispatchWelcomeEmailsForShop,
  notifyPlatformOwnerPlanEvent,
} from "@/lib/email";
import { isDemoSlug } from "@/lib/demoGuard";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const state = await getShopState(slug);
    if (state.settings.plan !== "enterprise") {
      return NextResponse.json(
        { error: "Multi-branch management requires Enterprise plan." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { branches: state.branches ?? [], maxBranches: 5 },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load branches.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    if (isDemoSlug(slug)) {
      const state = await getShopState(slug);
      return NextResponse.json({ ok: true, demo: true, state });
    }
    const body = await request.json();
    const shopName = String(body.shopName ?? "").trim();
    const address = String(body.address ?? "").trim();
    const branchSlug = String(body.slug ?? shopName).trim();

    if (!shopName) {
      return NextResponse.json(
        { error: "Branch name is required." },
        { status: 400 }
      );
    }
    if (!address) {
      return NextResponse.json(
        { error: "Branch address is required." },
        { status: 400 }
      );
    }

    const branch = await createEnterpriseBranch(slug, {
      shopName,
      slug: branchSlug,
      address,
      phone: body.phone ? String(body.phone) : undefined,
      openTime: body.openTime ? String(body.openTime) : undefined,
      closeTime: body.closeTime ? String(body.closeTime) : undefined,
      barberNames: Array.isArray(body.barberNames)
        ? body.barberNames.map(String)
        : undefined,
    });

    const origin = new URL(request.url).origin;
    try {
      await dispatchWelcomeEmailsForShop(branch.slug, origin);
    } catch {
      // Non-blocking welcome email
    }
    try {
      await notifyPlatformOwnerPlanEvent({
        eventType: "enterprise_branch",
        shopSlug: branch.slug,
        shopName: branch.shopName,
        plan: "enterprise",
        amountMyr: 0,
        ownerName: branch.ownerName,
        ownerEmail: branch.email,
        ownerPhone: branch.phone,
        ssmNumber: branch.ssmNumber,
        origin,
      });
    } catch {
      // Non-blocking owner alert
    }

    const state = await getShopState(slug);
    return NextResponse.json({ ok: true, branch, state }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to add branch.";
    const status = message.includes("Enterprise plan") ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
