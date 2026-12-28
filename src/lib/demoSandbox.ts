import { DEMO_SHOP_SLUG } from "./demoGuard";
import { formatOpenHoursRange, isWithinWorkingHours } from "./hours";
import { getMaxBarbers, hasProFeatures } from "./plans";
import {
  buildBarberProgressReports,
  buildPaceProfile,
  predictBookingDurationMin,
  simulateQueueWaitTimes,
  type CompletedCutSample,
} from "./paceLearning";
import type {
  BarberDutyStatus,
  BarberRevenueStat,
  BarberWithStatus,
  Booking,
  EnterpriseBranchSummary,
  NotificationLog,
  PaymentMethod,
  Service,
  ServiceUpsell,
  ShopSettings,
  ShopState,
} from "./types";

export const DEMO_STORAGE_KEY = "barbers_demo_sandbox_v2";
const LEGACY_DEMO_STORAGE_KEY = "barbers_demo_sandbox_v1";
export const DEMO_SESSION_CACHE_KEY = `barbers_state_${DEMO_SHOP_SLUG}`;
export const DEMO_TICKET_CACHE_KEY = `barbers_ticket_${DEMO_SHOP_SLUG}`;
export const DEMO_UPDATED_EVENT = "barbers_demo_updated";

const API_PREFIX = `/api/s/${DEMO_SHOP_SLUG}/`;

let interceptorRefCount = 0;
let originalFetch: typeof window.fetch | null = null;
let seedPromise: Promise<ShopState> | null = null;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function getNextId(ids: number[]): number {
  let max = 0;
  for (const id of ids) {
    if (Number.isFinite(id) && id > max) max = id;
  }
  return max + 1;
}

function getNextTicketCode(state: ShopState): string {
  const existing = [
    ...state.queue,
    ...state.preBookings,
    ...state.activeJobs,
    ...state.recentCompleted,
  ];
  let maxNum = 5;
  for (const b of existing) {
    const match = /^A(\d+)$/i.exec(b.ticketCode.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `A${String(maxNum + 1).padStart(2, "0")}`;
}

export function recomputeShopState(raw: ShopState): ShopState {
  const now = Date.now();
  const barberNameMap = new Map(raw.barbers.map((b) => [b.id, b.name]));

  const normalizeBooking = (b: Booking): Booking => ({
    ...b,
    barberName:
      b.barberId != null
        ? (barberNameMap.get(b.barberId) ?? b.barberName ?? "Any Barber")
        : "Any Barber",
  });

  const activeJobs = raw.activeJobs.map(normalizeBooking);
  const queue = raw.queue.map(normalizeBooking);
  const preBookings = raw.preBookings
    .map(normalizeBooking)
    .sort((a, b) => (a.scheduledAt ?? a.createdAt) - (b.scheduledAt ?? b.createdAt));
  const recentCompleted = raw.recentCompleted.map(normalizeBooking);

  const paceSamples: CompletedCutSample[] = recentCompleted
    .filter(
      (b) =>
        b.barberId != null &&
        b.startedAt != null &&
        b.completedAt != null &&
        b.completedAt > b.startedAt
    )
    .map((b) => ({
      barberId: Number(b.barberId),
      serviceIds: b.serviceIds ?? [],
      plannedMin: b.totalDurationMin || 30,
      startedAt: Number(b.startedAt),
      completedAt: Number(b.completedAt),
    }));
  const paceProfile = buildPaceProfile(paceSamples, now);

  const initialBarbers: BarberWithStatus[] = raw.barbers.map((barber) => {
    const currentJob =
      activeJobs.find((job) => job.barberId === barber.id) ?? null;
    const paceSummary = paceProfile.barbers.get(barber.id);
    let effectiveEndAt = currentJob?.estimatedEndAt ?? null;
    if (currentJob && currentJob.startedAt) {
      const predictedActiveMin = predictBookingDurationMin(
        currentJob.totalDurationMin,
        barber.id,
        currentJob.serviceIds ?? [],
        paceProfile
      );
      effectiveEndAt = currentJob.startedAt + predictedActiveMin * 60_000;
    }
    const remainingMin =
      currentJob && effectiveEndAt
        ? Math.max(1, Math.ceil((effectiveEndAt - now) / 60_000))
        : 0;
    const waitingForBarber = queue.filter((q) => q.barberId === barber.id);
    const queuedDuration = waitingForBarber.reduce(
      (sum, q) =>
        sum +
        predictBookingDurationMin(
          q.totalDurationMin,
          barber.id,
          q.serviceIds ?? [],
          paceProfile
        ),
      0
    );

    const dutyStatus: BarberDutyStatus =
      barber.dutyStatus === "available" ||
      barber.dutyStatus === "busy" ||
      barber.dutyStatus === "break" ||
      barber.dutyStatus === "on_leave"
        ? barber.dutyStatus
        : barber.isOnDuty
          ? "available"
          : "on_leave";

    return {
      ...barber,
      dutyStatus,
      isOnDuty: dutyStatus !== "on_leave",
      isBusy: currentJob !== null || dutyStatus === "busy",
      currentJob,
      remainingMin,
      waitingCount: waitingForBarber.length,
      estimatedWaitMin: remainingMin + queuedDuration,
      paceFactor: paceSummary?.paceFactor ?? paceProfile.shopPaceFactor,
      avgCutMin: paceSummary?.avgActualMin ?? null,
      learnedCutsCount: paceSummary?.sampleCount ?? 0,
    };
  });

  const simResult = simulateQueueWaitTimes({
    barbers: initialBarbers,
    queue,
    defaultDurationMin: raw.settings.defaultDurationMin,
    paceProfile,
  });

  const queueWithEta: Booking[] = queue.map((ticket) => {
    const est = simResult.ticketWaitMap.get(ticket.id);
    if (!est) return ticket;
    return {
      ...ticket,
      estimatedWaitMin: est.estimatedWaitMin,
      predictedDurationMin: est.predictedDurationMin,
    };
  });

  const barbers: BarberWithStatus[] = initialBarbers.map((barber) => ({
    ...barber,
    estimatedWaitMin:
      simResult.barberWaitMap.get(barber.id) ?? barber.estimatedWaitMin,
  }));

  const mytOffsetMs = 8 * 60 * 60 * 1000;
  const mytNow = new Date(now + mytOffsetMs);
  const startOfDayMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), mytNow.getUTCDate()) -
    mytOffsetMs;
  const barberProgress = buildBarberProgressReports({
    barbers,
    samples: paceSamples,
    statusLogs: [],
    now,
    startOfDayMs,
  });

  const existingStatsMap = new Map(
    (raw.barberStats ?? []).map((s) => [s.barberId, s])
  );
  const barberStats: BarberRevenueStat[] = barbers
    .map((b) => {
      const prev = existingStatsMap.get(b.id);
      const pct = b.commissionPct ?? prev?.commissionPct ?? 50;
      const todayRev = prev?.todayRevenue ?? 0;
      const monthRev = prev?.monthRevenue ?? 0;
      const todayComm = Math.round(todayRev * pct) / 100;
      const monthComm = Math.round(monthRev * pct) / 100;
      return {
        barberId: b.id,
        barberName: b.name,
        specialty: b.specialty,
        avatarUrl: b.avatarUrl,
        commissionPct: pct,
        todayRevenue: todayRev,
        todayCashRevenue: prev?.todayCashRevenue ?? 0,
        todayQrRevenue: prev?.todayQrRevenue ?? 0,
        todayCommissionAmount: todayComm,
        todayShopNetAmount: Math.max(0, todayRev - todayComm),
        todayCuts: prev?.todayCuts ?? 0,
        monthRevenue: monthRev,
        monthCashRevenue: prev?.monthCashRevenue ?? 0,
        monthQrRevenue: prev?.monthQrRevenue ?? 0,
        monthCommissionAmount: monthComm,
        monthShopNetAmount: Math.max(0, monthRev - monthComm),
        monthCuts: prev?.monthCuts ?? 0,
        allTimeRevenue: prev?.allTimeRevenue ?? 0,
        allTimeCuts: prev?.allTimeCuts ?? 0,
      };
    })
    .sort(
      (a, b) =>
        b.monthRevenue - a.monthRevenue ||
        b.todayRevenue - a.todayRevenue ||
        b.allTimeRevenue - a.allTimeRevenue
    );

  const existingBranches = raw.branches ?? [];
  const branches: EnterpriseBranchSummary[] =
    raw.settings.plan === "enterprise"
      ? (() => {
          const selfEntry: EnterpriseBranchSummary = {
            id: raw.settings.id,
            slug: raw.settings.slug,
            shopName: raw.settings.shopName,
            address: raw.settings.address,
            openHours: raw.settings.openHours,
            barberCount: barbers.length,
            queueCount: queue.length,
            todayRevenue: raw.todayRevenue,
            todayPaidCount: raw.todayPaidCount,
            monthRevenue: raw.monthRevenue,
            monthPaidCount: raw.monthPaidCount,
          };
          const others = existingBranches.filter(
            (b) => b.slug !== raw.settings.slug
          );
          return [selfEntry, ...others];
        })()
      : [];

  return {
    ...raw,
    settings: {
      ...raw.settings,
      voiceCalloutEnabled: Boolean(raw.settings.voiceCalloutEnabled),
      voiceCalloutVoice: String(raw.settings.voiceCalloutVoice ?? ""),
      upsellEnabled: Boolean(raw.settings.upsellEnabled),
      dailySummaryEnabled: Boolean(raw.settings.dailySummaryEnabled),
      loyaltyEnabled: Boolean(raw.settings.loyaltyEnabled),
      loyaltyStampsRequired: Number(raw.settings.loyaltyStampsRequired ?? 5) || 5,
      loyaltyRewardLabel:
        typeof raw.settings.loyaltyRewardLabel === "string"
          ? raw.settings.loyaltyRewardLabel
          : "RM 10 Off Your Next Cut",
      loyaltyDiscountAmount: Number(raw.settings.loyaltyDiscountAmount ?? 10) || 0,
    },
    customers: (raw.customers ?? []).map((c) => ({
      ...c,
      loyaltyStamps: Number(c.loyaltyStamps ?? 0) || 0,
      loyaltyRedeemedCount: Number(c.loyaltyRedeemedCount ?? 0) || 0,
    })),
    upsells: raw.upsells ?? [],
    branches,
    barbers,
    activeJobs,
    queue: queueWithEta,
    preBookings,
    recentCompleted,
    barberStats,
    learnedNewWalkInWaitMin: simResult.newWalkInWaitMin,
    learnedSamplesTotal: paceProfile.totalSamples,
    barberProgress,
    serverTime: now,
  };
}

function readLocalDemoState(): ShopState | null {
  try {
    window.localStorage.removeItem(LEGACY_DEMO_STORAGE_KEY);
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ShopState;
    if (parsed?.settings?.slug !== DEMO_SHOP_SLUG) return null;
    return recomputeShopState(parsed);
  } catch {
    return null;
  }
}

export function saveDemoState(next: ShopState): ShopState {
  const recomputed = recomputeShopState(next);
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(recomputed));
  } catch {
    // Ignore quota exceeded
  }
  try {
    window.sessionStorage.setItem(
      DEMO_SESSION_CACHE_KEY,
      JSON.stringify(recomputed)
    );
  } catch {
    // Ignore quota exceeded
  }
  window.dispatchEvent(
    new CustomEvent<ShopState>(DEMO_UPDATED_EVENT, { detail: recomputed })
  );
  return recomputed;
}

export async function loadOrSeedDemoState(
  origFetch: typeof window.fetch
): Promise<ShopState> {
  const cached = readLocalDemoState();
  if (cached) return cached;

  if (!seedPromise) {
    seedPromise = (async () => {
      const res = await origFetch(`/api/s/${DEMO_SHOP_SLUG}/state`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Failed to load demo shop baseline.");
      }
      const baseline = (await res.json()) as ShopState;
      return saveDemoState(baseline);
    })().finally(() => {
      seedPromise = null;
    });
  }

  return seedPromise;
}

export function resetDemoSandbox(): void {
  try {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
    window.localStorage.removeItem(DEMO_TICKET_CACHE_KEY);
  } catch {
    // Ignore
  }
  try {
    window.sessionStorage.removeItem(DEMO_SESSION_CACHE_KEY);
    window.sessionStorage.removeItem(DEMO_TICKET_CACHE_KEY);
  } catch {
    // Ignore
  }
  window.location.reload();
}

function appendNotification(
  state: ShopState,
  input: Omit<NotificationLog, "id" | "shopId" | "createdAt">
): NotificationLog[] {
  const nextId = getNextId(state.notifications.map((n) => n.id));
  const entry: NotificationLog = {
    id: nextId,
    shopId: state.settings.id,
    createdAt: Date.now(),
    ...input,
  };
  return [entry, ...state.notifications].slice(0, 30);
}

async function parseJsonBody(
  init?: RequestInit
): Promise<Record<string, unknown>> {
  if (!init?.body) return {};
  try {
    if (typeof init.body === "string") {
      return JSON.parse(init.body) as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

function extractDemoSubPath(input: RequestInfo | URL): {
  subPath: string;
  searchParams: URLSearchParams;
} | null {
  let rawUrl = "";
  if (typeof input === "string") {
    rawUrl = input;
  } else if (input instanceof URL) {
    rawUrl = input.toString();
  } else if (typeof Request !== "undefined" && input instanceof Request) {
    rawUrl = input.url;
  }
  if (!rawUrl) return null;

  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    if (!parsed.pathname.startsWith(API_PREFIX)) return null;
    const subPath = parsed.pathname.slice(API_PREFIX.length);
    if (subPath === "asset" || subPath.startsWith("asset/")) return null;
    return { subPath, searchParams: parsed.searchParams };
  } catch {
    return null;
  }
}

function applyRevenueForCheckout(
  state: ShopState,
  booking: Booking,
  method: PaymentMethod
): ShopState {
  if (booking.paymentStatus === "paid") return state;

  const amount = Number(booking.totalPrice || 0);
  const isCash = method === "cash";
  const isQr = method === "duitnow_qr";

  const barberStats = state.barberStats.map((stat) => {
    if (stat.barberId !== booking.barberId) return stat;
    return {
      ...stat,
      todayRevenue: stat.todayRevenue + amount,
      todayCashRevenue: stat.todayCashRevenue + (isCash ? amount : 0),
      todayQrRevenue: stat.todayQrRevenue + (isQr ? amount : 0),
      todayCuts: stat.todayCuts + 1,
      monthRevenue: stat.monthRevenue + amount,
      monthCashRevenue: stat.monthCashRevenue + (isCash ? amount : 0),
      monthQrRevenue: stat.monthQrRevenue + (isQr ? amount : 0),
      monthCuts: stat.monthCuts + 1,
      allTimeRevenue: stat.allTimeRevenue + amount,
      allTimeCuts: stat.allTimeCuts + 1,
    };
  });

  const cleanPhone = booking.customerPhone.replace(/[^0-9]/g, "");
  const awardStamp =
    state.settings.loyaltyEnabled &&
    hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
    !booking.loyaltyRewardApplied
      ? 1
      : 0;
  const customers = state.customers.map((c) => {
    if (c.phone.replace(/[^0-9]/g, "") !== cleanPhone) return c;
    return {
      ...c,
      totalSpent: c.totalSpent + amount,
      lastVisitAt: Date.now(),
      loyaltyStamps: (c.loyaltyStamps ?? 0) + awardStamp,
    };
  });

  return {
    ...state,
    todayRevenue: state.todayRevenue + amount,
    todayCashRevenue: state.todayCashRevenue + (isCash ? amount : 0),
    todayQrRevenue: state.todayQrRevenue + (isQr ? amount : 0),
    todayPaidCount: state.todayPaidCount + 1,
    monthRevenue: state.monthRevenue + amount,
    monthCashRevenue: state.monthCashRevenue + (isCash ? amount : 0),
    monthQrRevenue: state.monthQrRevenue + (isQr ? amount : 0),
    monthPaidCount: state.monthPaidCount + 1,
    barberStats,
    customers,
  };
}

export async function handleDemoApiRequest(
  subPath: string,
  searchParams: URLSearchParams,
  init: RequestInit | undefined,
  origFetch: typeof window.fetch
): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();

  try {
    // 1. GET /state
    if (subPath === "state" && method === "GET") {
      const state = await loadOrSeedDemoState(origFetch);
      return jsonResponse(state, 200);
    }

    const state = await loadOrSeedDemoState(origFetch);

    // 1b. GET /loyalty
    if (subPath === "loyalty" && method === "GET") {
      const isPro = hasProFeatures(state.settings.plan, state.settings.trialEndsAt);
      const enabled = isPro && Boolean(state.settings.loyaltyEnabled);
      const stampsRequired = Math.max(2, Number(state.settings.loyaltyStampsRequired ?? 5));
      const rewardLabel = state.settings.loyaltyRewardLabel || "RM 10 Off Your Next Cut";
      const discountAmount = Math.max(0, Number(state.settings.loyaltyDiscountAmount ?? 10));
      if (!enabled) {
        return jsonResponse(
          {
            enabled: false,
            found: false,
            stamps: 0,
            stampsRequired,
            redeemedCount: 0,
            rewardReady: false,
            rewardLabel: "",
            discountAmount: 0,
          },
          200
        );
      }
      const digits = (searchParams.get("phone") ?? "").replace(/[^0-9]/g, "");
      const matched =
        digits.length >= 7
          ? state.customers.find(
              (c) => c.phone.replace(/[^0-9]/g, "") === digits
            )
          : undefined;
      if (!matched) {
        return jsonResponse(
          {
            enabled: true,
            found: false,
            stamps: 0,
            stampsRequired,
            redeemedCount: 0,
            rewardReady: false,
            rewardLabel,
            discountAmount,
          },
          200
        );
      }
      const stamps = Number(matched.loyaltyStamps ?? 0);
      return jsonResponse(
        {
          enabled: true,
          found: true,
          customerName: matched.name,
          stamps,
          stampsRequired,
          redeemedCount: Number(matched.loyaltyRedeemedCount ?? 0),
          rewardReady: stamps >= stampsRequired,
          rewardLabel,
          discountAmount,
        },
        200
      );
    }

    // 2. POST /auth
    if (subPath === "auth" && method === "POST") {
      const body = await parseJsonBody(init);
      const pin = String(body.pin ?? "").trim();
      const role = body.role === "owner" ? "owner" : "staff";
      const ownerPin = (state.settings.ownerPin || "0000").trim();
      const staffPin = (state.settings.adminPin || "1234").trim();
      const valid =
        role === "owner"
          ? pin === ownerPin
          : pin === staffPin || pin === ownerPin;
      if (!valid) {
        return jsonResponse(
          {
            error:
              role === "owner" ? "Invalid Owner PIN." : "Invalid staff PIN.",
          },
          401
        );
      }
      return jsonResponse({ ok: true, demo: true }, 200);
    }

    // 3. POST /bookings
    if (subPath === "bookings" && method === "POST") {
      const body = await parseJsonBody(init);
      const customerName = String(body.customerName ?? "").trim();
      const customerPhone = String(body.customerPhone ?? "").trim();
      const staffAssisted = Boolean(body.staffAssisted);

      if (!customerName) {
        return jsonResponse({ error: "Customer name is required." }, 400);
      }
      if (!customerPhone && !staffAssisted) {
        return jsonResponse(
          {
            error:
              "Phone / WhatsApp number is required for queue alerts & promotions.",
          },
          400
        );
      }

      const serviceIds = Array.isArray(body.serviceIds)
        ? body.serviceIds.map(Number)
        : [];
      const upsellIds = Array.isArray(body.upsellIds)
        ? body.upsellIds.map(Number).filter((n) => Number.isFinite(n))
        : [];
      const barberId =
        body.barberId === null ||
        body.barberId === undefined ||
        body.barberId === ""
          ? null
          : Number(body.barberId);
      const bookingType =
        body.bookingType === "pre_book" ? "pre_book" : "walk_in";
      const scheduledAt = body.scheduledAt ? Number(body.scheduledAt) : null;
      const depositRef = body.depositRef ? String(body.depositRef).trim() : "";
      const styleNote = body.styleNote
        ? String(body.styleNote).trim().slice(0, 240)
        : "";
      const marketingOptIn = body.marketingOptIn !== false;

      if (bookingType === "pre_book") {
        if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
          return jsonResponse(
            {
              error:
                "Advance Pre-Booking is available on Pro plan. Upgrade to unlock future time slots.",
            },
            400
          );
        }
        if (
          !scheduledAt ||
          !isWithinWorkingHours(
            state.settings.openTime,
            state.settings.closeTime,
            scheduledAt
          )
        ) {
          return jsonResponse(
            {
              error: `Selected slot is outside working hours (${state.settings.openHours}).`,
            },
            400
          );
        }
      }

      const selectedServices = state.services.filter(
        (s) => s.isActive && serviceIds.includes(s.id)
      );
      if (selectedServices.length === 0) {
        return jsonResponse(
          { error: "Please select at least one active service." },
          400
        );
      }

      const selectedUpsells =
        hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
        state.settings.upsellEnabled &&
        upsellIds.length > 0
          ? (state.upsells ?? []).filter(
              (u) => u.isActive && upsellIds.includes(u.id)
            )
          : [];

      const totalDurationMin =
        selectedServices.reduce((sum, s) => sum + s.durationMin, 0) +
        selectedUpsells.reduce((sum, u) => sum + u.durationMin, 0);
      const totalPrice =
        selectedServices.reduce((sum, s) => sum + s.price, 0) +
        selectedUpsells.reduce((sum, u) => sum + u.price, 0);
      const serviceNames = [
        ...selectedServices.map((s) => s.name),
        ...selectedUpsells.map((u) => u.name),
      ].join(" + ");

      let assignedBarberId = barberId;
      if (bookingType === "pre_book" && scheduledAt) {
        const newStart = scheduledAt;
        const newEnd = newStart + Math.max(15, totalDurationMin) * 60_000;
        const busyBarberIds = new Set<number>();
        for (const existing of state.preBookings) {
          if (existing.barberId == null || existing.scheduledAt == null) continue;
          const bStart = existing.scheduledAt;
          const bEnd = bStart + Math.max(15, existing.totalDurationMin) * 60_000;
          if (bStart < newEnd && newStart < bEnd) {
            busyBarberIds.add(existing.barberId);
          }
        }
        if (assignedBarberId !== null) {
          if (busyBarberIds.has(assignedBarberId)) {
            const barberName =
              state.barbers.find((b) => b.id === assignedBarberId)?.name ??
              "This barber";
            const when = new Date(newStart).toLocaleString("en-MY", {
              dateStyle: "medium",
              timeStyle: "short",
            });
            return jsonResponse(
              {
                error: `${barberName} is already booked for that slot (${when}). Please choose another time or barber.`,
              },
              400
            );
          }
        } else {
          const onDuty = state.barbers.filter((b) => b.isOnDuty);
          const freeBarbers = onDuty.filter((b) => !busyBarberIds.has(b.id));
          if (onDuty.length > 0 && freeBarbers.length === 0) {
            return jsonResponse(
              {
                error:
                  "All barbers are already booked at this time slot. Please pick another time.",
              },
              400
            );
          }
          if (freeBarbers.length > 0) {
            freeBarbers.sort(
              (a, b) => a.estimatedWaitMin - b.estimatedWaitMin || a.id - b.id
            );
            assignedBarberId = freeBarbers[0].id;
          }
        }
      }
      // For walk-in "First Available" (assignedBarberId === null), keep barberId null
      // so the ticket sits in the shared pool and clears strictly by queue order.

      const assignedBarber =
        assignedBarberId !== null
          ? state.barbers.find((b) => b.id === assignedBarberId) ?? null
          : null;

      const allIds = [
        ...state.queue,
        ...state.preBookings,
        ...state.activeJobs,
        ...state.recentCompleted,
      ].map((b) => b.id);
      const now = Date.now();
      const ticketCode = getNextTicketCode(state);
      const redeemLoyalty = Boolean(body.redeemLoyalty);
      const phoneDigits = customerPhone.replace(/[^0-9]/g, "");
      const matchedCust = state.customers.find(
        (c) => c.phone.replace(/[^0-9]/g, "") === phoneDigits
      );
      let loyaltyRewardApplied = false;
      let loyaltyDiscountAmount = 0;
      let finalTotalPrice = totalPrice;
      const stampsRequired = Math.max(2, Number(state.settings.loyaltyStampsRequired ?? 5));

      if (
        redeemLoyalty &&
        state.settings.loyaltyEnabled &&
        hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
        matchedCust &&
        (matchedCust.loyaltyStamps ?? 0) >= stampsRequired
      ) {
        loyaltyDiscountAmount = Math.min(
          totalPrice,
          Math.max(0, Number(state.settings.loyaltyDiscountAmount ?? 0))
        );
        finalTotalPrice = Math.max(0, totalPrice - loyaltyDiscountAmount);
        loyaltyRewardApplied = true;
      }

      const booking: Booking = {
        id: Math.max(getNextId(allIds), now % 1_000_000_000),
        shopId: state.settings.id,
        ticketCode,
        customerName,
        customerPhone,
        marketingOptIn,
        barberId: assignedBarber?.id ?? null,
        barberName: assignedBarber?.name ?? "Any Barber",
        serviceIds: selectedServices.map((s) => s.id),
        serviceNames,
        totalDurationMin,
        totalPrice: finalTotalPrice,
        bookingType,
        scheduledAt: bookingType === "pre_book" ? scheduledAt : null,
        depositRef,
        styleNote,
        loyaltyRewardApplied,
        loyaltyDiscountAmount,
        status: "waiting",
        paymentStatus: "unpaid",
        paymentMethod: "",
        createdAt: now,
        startedAt: null,
        estimatedEndAt: null,
        completedAt: null,
      };

      const existingCustIdx = phoneDigits
        ? state.customers.findIndex(
            (c) => c.phone.replace(/[^0-9]/g, "") === phoneDigits
          )
        : -1;
      const customers = !phoneDigits
        ? state.customers
        : existingCustIdx >= 0
          ? state.customers.map((c, idx) =>
              idx === existingCustIdx
                ? {
                    ...c,
                    name: customerName,
                    marketingOptIn,
                    visitsCount: c.visitsCount + 1,
                    lastVisitAt: now,
                    loyaltyStamps: loyaltyRewardApplied
                      ? Math.max(0, (c.loyaltyStamps ?? 0) - stampsRequired)
                      : (c.loyaltyStamps ?? 0),
                    loyaltyRedeemedCount: loyaltyRewardApplied
                      ? (c.loyaltyRedeemedCount ?? 0) + 1
                      : (c.loyaltyRedeemedCount ?? 0),
                  }
                : c
            )
          : [
              {
                id: getNextId(state.customers.map((c) => c.id)),
                shopId: state.settings.id,
                name: customerName,
                phone: customerPhone,
                marketingOptIn,
                visitsCount: 1,
                noShowCount: 0,
                totalSpent: 0,
                lastVisitAt: now,
                loyaltyStamps: 0,
                loyaltyRedeemedCount: 0,
              },
              ...state.customers,
            ];

      let notifications = state.notifications;
      if (bookingType === "pre_book" && scheduledAt) {
        const when = new Date(scheduledAt).toLocaleString("en-MY", {
          dateStyle: "medium",
          timeStyle: "short",
        });
        notifications = appendNotification(state, {
          customerName,
          customerPhone,
          channel: "simulated",
          eventType: "prebook_confirmed",
          message: `Hi ${customerName}, your pre-booking #${ticketCode} at ${state.settings.shopName} is confirmed for ${when}. Please arrive within ${state.settings.gracePeriodMin} mins of your slot.`,
          status: "logged",
        });
      }

      saveDemoState({
        ...state,
        queue: bookingType === "walk_in" ? [...state.queue, booking] : state.queue,
        preBookings:
          bookingType === "pre_book"
            ? [...state.preBookings, booking]
            : state.preBookings,
        customers,
        notifications,
      });

      return jsonResponse({ booking, demo: true }, 201);
    }

    // 4. PATCH /bookings/:id
    if (subPath.startsWith("bookings/") && method === "PATCH") {
      const bookingId = Number(subPath.slice("bookings/".length));
      if (!Number.isFinite(bookingId)) {
        return jsonResponse({ error: "Invalid booking ID" }, 400);
      }
      const body = await parseJsonBody(init);
      const action = String(body.action ?? "") as
        | "start"
        | "complete"
        | "checkout"
        | "cancel"
        | "no_show"
        | "reassign";
      const barberId =
        body.barberId === undefined
          ? undefined
          : body.barberId === null
            ? null
            : Number(body.barberId);
      const paymentMethod = (body.paymentMethod ?? "") as PaymentMethod;

      let target: Booking | undefined =
        state.queue.find((b) => b.id === bookingId) ??
        state.preBookings.find((b) => b.id === bookingId) ??
        state.activeJobs.find((b) => b.id === bookingId) ??
        state.recentCompleted.find((b) => b.id === bookingId);

      if (!target) {
        return jsonResponse({ error: "Booking not found." }, 404);
      }

      let queue = state.queue.filter((b) => b.id !== bookingId);
      let preBookings = state.preBookings.filter((b) => b.id !== bookingId);
      let activeJobs = state.activeJobs.filter((b) => b.id !== bookingId);
      let recentCompleted = state.recentCompleted.filter(
        (b) => b.id !== bookingId
      );
      let customers = state.customers;
      let notifications = state.notifications;
      let working: ShopState = { ...state };
      const now = Date.now();

      if (action === "start") {
        let assignedId =
          barberId !== undefined ? barberId : target.barberId;
        if (assignedId == null) {
          const freeBarbers = state.barbers
            .filter(
              (b) =>
                b.isOnDuty &&
                b.dutyStatus === "available" &&
                !activeJobs.some((j) => j.barberId === b.id)
            )
            .sort((a, b) => {
              const aHasRequest = queue.some((q) => q.barberId === a.id) ? 1 : 0;
              const bHasRequest = queue.some((q) => q.barberId === b.id) ? 1 : 0;
              if (aHasRequest !== bHasRequest) return aHasRequest - bHasRequest;
              return a.id - b.id;
            });
          const freeBarber = freeBarbers[0];
          if (!freeBarber) {
            return jsonResponse(
              {
                error:
                  "No free available barber right now. Finish an active cut or select a barber first.",
              },
              400
            );
          }
          assignedId = freeBarber.id;
        }
        const barber =
          state.barbers.find((b) => b.id === assignedId) ?? null;
        const startPaceSamples: CompletedCutSample[] = recentCompleted
          .filter(
            (b) =>
              b.barberId != null &&
              b.startedAt != null &&
              b.completedAt != null &&
              b.completedAt > b.startedAt
          )
          .map((b) => ({
            barberId: Number(b.barberId),
            serviceIds: b.serviceIds ?? [],
            plannedMin: b.totalDurationMin || 30,
            startedAt: Number(b.startedAt),
            completedAt: Number(b.completedAt),
          }));
        const startPaceProfile = buildPaceProfile(startPaceSamples, now);
        const predictedDurationMin = predictBookingDurationMin(
          target.totalDurationMin,
          barber?.id ?? assignedId ?? null,
          target.serviceIds ?? [],
          startPaceProfile
        );
        target = {
          ...target,
          barberId: barber?.id ?? assignedId ?? null,
          barberName: barber?.name ?? target.barberName,
          status: "in_progress",
          startedAt: now,
          estimatedEndAt: now + Math.max(5, predictedDurationMin) * 60_000,
        };
        activeJobs = [...activeJobs, target];
        if (barber) {
          working = {
            ...working,
            barbers: working.barbers.map((b) =>
              b.id === barber.id
                ? { ...b, dutyStatus: "available", isOnDuty: true }
                : b
            ),
          };
        }
      } else if (action === "complete") {
        const effectiveMethod: PaymentMethod =
          paymentMethod === "cash" || paymentMethod === "duitnow_qr"
            ? paymentMethod
            : target.paymentMethod;
        const paid =
          effectiveMethod === "cash" || effectiveMethod === "duitnow_qr";
        const updated: Booking = {
          ...target,
          status: "completed",
          completedAt: now,
          paymentStatus: paid ? "paid" : target.paymentStatus,
          paymentMethod: paid ? effectiveMethod : target.paymentMethod,
        };
        recentCompleted = [updated, ...recentCompleted].slice(0, 30);
        if (paid) {
          working = applyRevenueForCheckout(working, target, effectiveMethod);
          customers = working.customers;
        }
        const nextWait = queue[0];
        if (nextWait) {
          notifications = appendNotification(working, {
            customerName: nextWait.customerName,
            customerPhone: nextWait.customerPhone,
            channel: "simulated",
            eventType: "queue_next",
            message: `Hi ${nextWait.customerName} (#${nextWait.ticketCode}), you're next in 5 minutes at ${state.settings.shopName}! Please head to your barber chair.`,
            status: "logged",
          });
        }
      } else if (action === "checkout") {
        const effectiveMethod: PaymentMethod =
          paymentMethod === "duitnow_qr" ? "duitnow_qr" : "cash";
        const updated: Booking = {
          ...target,
          status: "completed",
          completedAt: target.completedAt ?? now,
          paymentStatus: "paid",
          paymentMethod: effectiveMethod,
        };
        recentCompleted = [updated, ...recentCompleted].slice(0, 30);
        working = applyRevenueForCheckout(working, target, effectiveMethod);
        customers = working.customers;
        const nextWait = queue[0];
        if (nextWait) {
          notifications = appendNotification(working, {
            customerName: nextWait.customerName,
            customerPhone: nextWait.customerPhone,
            channel: "simulated",
            eventType: "queue_next",
            message: `Hi ${nextWait.customerName} (#${nextWait.ticketCode}), you're next in 5 minutes at ${state.settings.shopName}! Please head to your barber chair.`,
            status: "logged",
          });
        }
      } else if (action === "cancel") {
        if (target.loyaltyRewardApplied) {
          const phoneDigits = target.customerPhone.replace(/[^0-9]/g, "");
          const stampsRequired = Math.max(
            2,
            Number(state.settings.loyaltyStampsRequired ?? 5)
          );
          customers = customers.map((c) =>
            c.phone.replace(/[^0-9]/g, "") === phoneDigits
              ? {
                  ...c,
                  loyaltyStamps: (c.loyaltyStamps ?? 0) + stampsRequired,
                  loyaltyRedeemedCount: Math.max(
                    0,
                    (c.loyaltyRedeemedCount ?? 0) - 1
                  ),
                }
              : c
          );
        }
      } else if (action === "no_show") {
        const cleanPhone = target.customerPhone.trim();
        customers = customers.map((c) =>
          c.phone.trim() === cleanPhone
            ? { ...c, noShowCount: c.noShowCount + 1 }
            : c
        );
      } else if (action === "reassign") {
        const nextBarberId = barberId !== undefined ? barberId : null;
        const barber =
          nextBarberId != null
            ? state.barbers.find((b) => b.id === nextBarberId) ?? null
            : null;
        const updated: Booking = {
          ...target,
          barberId: barber?.id ?? null,
          barberName: barber?.name ?? "Any Barber",
        };
        if (updated.status === "in_progress") {
          activeJobs = [...activeJobs, updated];
        } else if (updated.status === "waiting" && updated.bookingType === "pre_book") {
          preBookings = [...preBookings, updated];
        } else if (updated.status === "waiting") {
          queue = [...queue, updated];
        } else {
          recentCompleted = [updated, ...recentCompleted].slice(0, 30);
        }
      }

      const saved = saveDemoState({
        ...working,
        queue,
        preBookings,
        activeJobs,
        recentCompleted,
        customers,
        notifications,
      });

      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 5. POST /barbers
    if (subPath === "barbers" && method === "POST") {
      const body = await parseJsonBody(init);
      const name = String(body.name ?? "").trim();
      if (!name) {
        return jsonResponse({ error: "Barber name is required." }, 400);
      }
      const existingId = body.id ? Number(body.id) : undefined;
      let barbers = [...state.barbers];

      const resolvedStatus: BarberDutyStatus =
        body.dutyStatus === "available" ||
        body.dutyStatus === "busy" ||
        body.dutyStatus === "break" ||
        body.dutyStatus === "on_leave"
          ? body.dutyStatus
          : body.isOnDuty === false
            ? "on_leave"
            : "available";

      if (existingId) {
        barbers = barbers.map((b) =>
          b.id === existingId
            ? {
                ...b,
                name,
                specialty:
                  body.specialty !== undefined
                    ? String(body.specialty)
                    : b.specialty,
                avatarColor:
                  body.avatarColor !== undefined
                    ? String(body.avatarColor)
                    : b.avatarColor,
                avatarUrl:
                  body.avatarUrl !== undefined
                    ? String(body.avatarUrl)
                    : b.avatarUrl,
                dutyStatus: resolvedStatus,
                isOnDuty: resolvedStatus !== "on_leave",
              }
            : b
        );
      } else {
        const maxBarbers = getMaxBarbers(state.settings.plan);
        if (barbers.length >= maxBarbers) {
          return jsonResponse(
            {
              error: `Starter plan allows up to ${maxBarbers} barbers. Upgrade to Pro for unlimited barbers.`,
            },
            400
          );
        }
        const newBarber: BarberWithStatus = {
          id: getNextId(barbers.map((b) => b.id)),
          shopId: state.settings.id,
          name,
          specialty: body.specialty ? String(body.specialty) : "Master Barber",
          avatarColor: body.avatarColor ? String(body.avatarColor) : "#D4A853",
          avatarUrl: body.avatarUrl ? String(body.avatarUrl) : "",
          dutyStatus: resolvedStatus,
          isOnDuty: resolvedStatus !== "on_leave",
          isBusy: resolvedStatus === "busy",
          currentJob: null,
          remainingMin: 0,
          waitingCount: 0,
          estimatedWaitMin: 0,
        };
        barbers.push(newBarber);
      }

      const saved = saveDemoState({ ...state, barbers });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 5b. PATCH /barbers (duty status)
    if (subPath === "barbers" && method === "PATCH") {
      const body = await parseJsonBody(init);
      const id = Number(body.id);
      const dutyStatus = String(body.dutyStatus ?? "").toLowerCase() as BarberDutyStatus;
      if (!Number.isFinite(id) || id <= 0) {
        return jsonResponse({ error: "Invalid barber ID." }, 400);
      }
      if (
        dutyStatus !== "available" &&
        dutyStatus !== "busy" &&
        dutyStatus !== "break" &&
        dutyStatus !== "on_leave"
      ) {
        return jsonResponse({ error: "Invalid barber status." }, 400);
      }
      const barbers = state.barbers.map((b) =>
        b.id === id
          ? {
              ...b,
              dutyStatus,
              isOnDuty: dutyStatus !== "on_leave",
            }
          : b
      );
      const saved = saveDemoState({ ...state, barbers });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 6. DELETE /barbers
    if (subPath === "barbers" && method === "DELETE") {
      const id = Number(searchParams.get("id"));
      if (!Number.isFinite(id)) {
        return jsonResponse({ error: "Invalid barber ID" }, 400);
      }
      const barbers = state.barbers.filter((b) => b.id !== id);
      const barberStats = state.barberStats.filter((s) => s.barberId !== id);
      const saved = saveDemoState({ ...state, barbers, barberStats });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 7. POST /services
    if (subPath === "services" && method === "POST") {
      const body = await parseJsonBody(init);
      const name = String(body.name ?? "").trim();
      if (!name) {
        return jsonResponse({ error: "Service name is required." }, 400);
      }
      const existingId = body.id ? Number(body.id) : undefined;
      let services = [...state.services];

      if (existingId) {
        services = services.map((s) =>
          s.id === existingId
            ? {
                ...s,
                name,
                description:
                  body.description !== undefined
                    ? String(body.description)
                    : s.description,
                price:
                  body.price !== undefined ? Number(body.price) : s.price,
                durationMin:
                  body.durationMin !== undefined
                    ? Number(body.durationMin)
                    : s.durationMin,
                category:
                  body.category !== undefined
                    ? String(body.category)
                    : s.category,
                isActive: body.isActive !== false,
              }
            : s
        );
      } else {
        const newService: Service = {
          id: getNextId(services.map((s) => s.id)),
          shopId: state.settings.id,
          name,
          description: body.description ? String(body.description) : "",
          price: Number(body.price ?? 0),
          durationMin: Number(body.durationMin ?? 30),
          category: body.category ? String(body.category) : "Haircut",
          isActive: body.isActive !== false,
          sortOrder: services.length + 1,
        };
        services.push(newService);
      }

      const saved = saveDemoState({ ...state, services });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 8. DELETE /services
    if (subPath === "services" && method === "DELETE") {
      const id = Number(searchParams.get("id"));
      if (!Number.isFinite(id)) {
        return jsonResponse({ error: "Invalid service ID" }, 400);
      }
      const services = state.services.filter((s) => s.id !== id);
      const saved = saveDemoState({ ...state, services });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 8b. POST /upsells
    if (subPath === "upsells" && method === "POST") {
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return jsonResponse(
          { error: "Smart Service Upsell requires Pro plan." },
          403
        );
      }
      const body = await parseJsonBody(init);
      const name = String(body.name ?? "").trim();
      if (!name) {
        return jsonResponse({ error: "Add-on name is required." }, 400);
      }
      const existingId = body.id ? Number(body.id) : undefined;
      let upsells: ServiceUpsell[] = [...(state.upsells ?? [])];

      if (existingId) {
        upsells = upsells.map((u) =>
          u.id === existingId
            ? {
                ...u,
                name,
                pitch: body.pitch !== undefined ? String(body.pitch) : u.pitch,
                price: body.price !== undefined ? Number(body.price) : u.price,
                durationMin:
                  body.durationMin !== undefined
                    ? Number(body.durationMin)
                    : u.durationMin,
                triggerCategory:
                  body.triggerCategory !== undefined
                    ? String(body.triggerCategory)
                    : u.triggerCategory,
                isActive: body.isActive !== false,
              }
            : u
        );
      } else {
        upsells.push({
          id: getNextId(upsells.map((u) => u.id)),
          shopId: state.settings.id,
          name,
          pitch: body.pitch ? String(body.pitch) : "",
          price: Math.max(0, Number(body.price ?? 0)),
          durationMin: Math.max(0, Math.round(Number(body.durationMin ?? 10))),
          triggerCategory: body.triggerCategory
            ? String(body.triggerCategory)
            : "All",
          isActive: body.isActive !== false,
          sortOrder: upsells.length + 1,
        });
      }

      const saved = saveDemoState({ ...state, upsells });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 8c. DELETE /upsells
    if (subPath === "upsells" && method === "DELETE") {
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return jsonResponse(
          { error: "Smart Service Upsell requires Pro plan." },
          403
        );
      }
      const id = Number(searchParams.get("id"));
      if (!Number.isFinite(id)) {
        return jsonResponse({ error: "Invalid add-on ID" }, 400);
      }
      const upsells = (state.upsells ?? []).filter((u) => u.id !== id);
      const saved = saveDemoState({ ...state, upsells });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 8d. GET/POST /branches
    if (subPath === "branches" && method === "GET") {
      if (state.settings.plan !== "enterprise") {
        return jsonResponse(
          { error: "Multi-branch management requires Enterprise plan." },
          403
        );
      }
      return jsonResponse(
        { branches: state.branches ?? [], maxBranches: 5, demo: true },
        200
      );
    }
    if (subPath === "branches" && method === "POST") {
      if (state.settings.plan !== "enterprise") {
        return jsonResponse(
          { error: "Adding branches requires an active Enterprise plan." },
          403
        );
      }
      const body = await parseJsonBody(init);
      const shopName = String(body.shopName ?? "").trim();
      const address = String(body.address ?? "").trim();
      if (!shopName || !address) {
        return jsonResponse(
          { error: "Branch name and address are required." },
          400
        );
      }
      const currentBranches = state.branches ?? [];
      if (currentBranches.length >= 5) {
        return jsonResponse(
          { error: "Enterprise plan supports up to 5 branches per SSM registration." },
          400
        );
      }
      const cleanSlug = String(body.slug ?? shopName)
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      if (!cleanSlug || cleanSlug.length < 2) {
        return jsonResponse(
          { error: "Branch URL slug must be at least 2 characters." },
          400
        );
      }
      const newBranch: EnterpriseBranchSummary = {
        id: getNextId(currentBranches.map((b) => b.id)),
        slug: cleanSlug,
        shopName,
        address,
        openHours: state.settings.openHours,
        barberCount: Array.isArray(body.barberNames)
          ? body.barberNames.filter(Boolean).length || 2
          : 2,
        queueCount: 0,
        todayRevenue: 0,
        todayPaidCount: 0,
        monthRevenue: 0,
        monthPaidCount: 0,
      };
      const saved = saveDemoState({
        ...state,
        branches: [...currentBranches, newBranch],
      });
      return jsonResponse(
        { ok: true, demo: true, branch: newBranch, state: saved },
        201
      );
    }

    // 9. PATCH /settings
    if (subPath === "settings" && method === "PATCH") {
      const body = (await parseJsonBody(init)) as Partial<ShopSettings>;
      const next: ShopSettings = { ...state.settings };

      if (body.shopName !== undefined) next.shopName = body.shopName.trim();
      if (body.tagline !== undefined) next.tagline = body.tagline.trim();
      if (body.currency !== undefined) next.currency = body.currency.trim();
      if (body.defaultDurationMin !== undefined) {
        next.defaultDurationMin = Math.max(
          5,
          Math.round(Number(body.defaultDurationMin))
        );
      }
      if (body.openHours !== undefined) next.openHours = body.openHours.trim();
      if (body.openTime !== undefined) next.openTime = body.openTime.trim();
      if (body.closeTime !== undefined) next.closeTime = body.closeTime.trim();
      if (body.openTime !== undefined || body.closeTime !== undefined) {
        next.openHours = formatOpenHoursRange(next.openTime, next.closeTime);
      }
      if (body.logoUrl !== undefined && !body.logoUrl.startsWith("/api/s/")) {
        next.logoUrl = body.logoUrl.trim();
      }
      if (
        body.duitnowQrUrl !== undefined &&
        !body.duitnowQrUrl.startsWith("/api/s/")
      ) {
        next.duitnowQrUrl = body.duitnowQrUrl.trim();
      }
      if (body.youtubeUrl !== undefined) next.youtubeUrl = body.youtubeUrl.trim();
      if (body.ownerName !== undefined) next.ownerName = body.ownerName.trim();
      if (body.phone !== undefined) next.phone = body.phone.trim();
      if (body.ssmName !== undefined) next.ssmName = body.ssmName.trim();
      if (body.ssmNumber !== undefined) next.ssmNumber = body.ssmNumber.trim();
      if (body.address !== undefined) next.address = body.address.trim();
      if (body.gracePeriodMin !== undefined) {
        next.gracePeriodMin = Math.max(
          5,
          Math.round(Number(body.gracePeriodMin))
        );
      }
      if (body.depositAmount !== undefined) {
        next.depositAmount = Math.max(0, Number(body.depositAmount));
      }
      if (body.voiceCalloutEnabled !== undefined) {
        next.voiceCalloutEnabled = Boolean(body.voiceCalloutEnabled);
      }
      if (body.voiceCalloutVoice !== undefined) {
        next.voiceCalloutVoice = String(body.voiceCalloutVoice).trim().slice(0, 160);
      }
      if (body.upsellEnabled !== undefined) {
        next.upsellEnabled = Boolean(body.upsellEnabled);
      }
      if (body.dailySummaryEnabled !== undefined) {
        next.dailySummaryEnabled = Boolean(body.dailySummaryEnabled);
      }
      if (body.loyaltyEnabled !== undefined) {
        next.loyaltyEnabled = Boolean(body.loyaltyEnabled);
      }
      if (body.loyaltyStampsRequired !== undefined) {
        next.loyaltyStampsRequired = Math.min(
          20,
          Math.max(2, Math.round(Number(body.loyaltyStampsRequired)))
        );
      }
      if (body.loyaltyRewardLabel !== undefined) {
        next.loyaltyRewardLabel =
          String(body.loyaltyRewardLabel).trim().slice(0, 80) ||
          "RM 10 Off Your Next Cut";
      }
      if (body.loyaltyDiscountAmount !== undefined) {
        next.loyaltyDiscountAmount = Math.max(
          0,
          Number(body.loyaltyDiscountAmount)
        );
      }
      if (body.adminPin !== undefined && body.adminPin.trim()) {
        next.adminPin = body.adminPin.trim();
      }
      if (body.ownerPin !== undefined && body.ownerPin.trim()) {
        next.ownerPin = body.ownerPin.trim();
      }

      const saved = saveDemoState({ ...state, settings: next });
      return jsonResponse({ ok: true, demo: true, state: saved }, 200);
    }

    // 10. POST /reminders/monthly
    if (subPath === "reminders/monthly" && method === "POST") {
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return jsonResponse(
          { error: "Automated reminders require Pro plan." },
          403
        );
      }
      const body = await parseJsonBody(init);
      const includeAllForDemo = Boolean(body.includeAllForDemo);
      const thirtyDaysAgo = Date.now() - 30 * 86_400_000;
      const targets = state.customers.filter(
        (c) =>
          c.marketingOptIn &&
          (includeAllForDemo || c.lastVisitAt < thirtyDaysAgo)
      );
      let notifications = state.notifications;
      for (const customer of targets) {
        notifications = appendNotification(
          { ...state, notifications },
          {
            customerName: customer.name,
            customerPhone: customer.phone,
            channel: "simulated",
            eventType: "monthly_reminder",
            message: `Hey ${customer.name}, we didn't see you for a month at ${state.settings.shopName} — for sure your hair is getting long enough! Tap to pre-book your next cut anytime.`,
            status: "logged",
          }
        );
      }
      saveDemoState({ ...state, notifications });
      return jsonResponse({ ok: true, count: targets.length, demo: true }, 200);
    }

    // 11. POST /reminders/prebook
    if (subPath === "reminders/prebook" && method === "POST") {
      if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
        return jsonResponse(
          { error: "Automated reminders require Pro plan." },
          403
        );
      }
      let notifications = state.notifications;
      for (const booking of state.preBookings) {
        notifications = appendNotification(
          { ...state, notifications },
          {
            customerName: booking.customerName,
            customerPhone: booking.customerPhone,
            channel: "simulated",
            eventType: "prebook_1h",
            message: `Reminder: Your pre-booking #${booking.ticketCode} at ${state.settings.shopName} is coming up soon!`,
            status: "logged",
          }
        );
      }
      saveDemoState({ ...state, notifications });
      return jsonResponse(
        { ok: true, count: state.preBookings.length, demo: true },
        200
      );
    }

    // 12. GET /billing
    if (subPath === "billing" && method === "GET") {
      const planParam = searchParams.get("plan") ?? "";
      const validPlan: ShopSettings["plan"] =
        planParam === "starter" ||
        planParam === "pro" ||
        planParam === "enterprise"
          ? planParam
          : state.settings.plan;
      saveDemoState({
        ...state,
        settings: {
          ...state.settings,
          plan: validPlan,
          subscriptionStatus: "active",
        },
      });
      return jsonResponse(
        { ok: true, activated: true, plan: validPlan, demo: true },
        200
      );
    }

    // 13. POST /billing
    if (subPath === "billing" && method === "POST") {
      const body = await parseJsonBody(init);
      const rawTarget = String(body.targetPlan ?? "");
      const effectivePlan: "starter" | "pro" | "enterprise" =
        rawTarget === "starter" ||
        rawTarget === "pro" ||
        rawTarget === "enterprise"
          ? rawTarget
          : state.settings.plan === "trial"
            ? "pro"
            : (state.settings.plan as "starter" | "pro" | "enterprise");
      saveDemoState({
        ...state,
        settings: {
          ...state.settings,
          plan: effectivePlan,
          subscriptionStatus: "active",
        },
      });
      return jsonResponse(
        {
          ok: true,
          method: "toyyibpay",
          redirectUrl: `/${DEMO_SHOP_SLUG}/admin`,
          demo: true,
        },
        200
      );
    }

    // Fallback for any other unhandled sub-path
    return origFetch(
      `/api/s/${DEMO_SHOP_SLUG}/${subPath}${
        searchParams.toString() ? `?${searchParams.toString()}` : ""
      }`,
      init
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Demo sandbox error.";
    return jsonResponse({ error: message }, 400);
  }
}

export function installDemoFetchInterceptor(): void {
  if (typeof window === "undefined") return;
  interceptorRefCount += 1;
  if (interceptorRefCount > 1 && originalFetch) return;

  originalFetch = window.fetch.bind(window);
  const orig = originalFetch;

  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const match = extractDemoSubPath(input);
    if (!match) {
      return orig(input, init);
    }
    return handleDemoApiRequest(match.subPath, match.searchParams, init, orig);
  };
}

export function uninstallDemoFetchInterceptor(): void {
  if (typeof window === "undefined") return;
  interceptorRefCount = Math.max(0, interceptorRefCount - 1);
  if (interceptorRefCount === 0 && originalFetch) {
    window.fetch = originalFetch;
    originalFetch = null;
  }
}
