import type {
  BarberDailyCutProgress,
  BarberDutyStatus,
  BarberProgressReport,
  BarberWithStatus,
  Booking,
} from "./types";

export interface CompletedCutSample {
  barberId: number;
  serviceIds: number[];
  plannedMin: number;
  startedAt: number;
  completedAt: number;
}

export interface BarberPaceSummary {
  paceFactor: number;
  avgActualMin: number | null;
  sampleCount: number;
}

export interface ShopPaceProfile {
  shopPaceFactor: number;
  totalSamples: number;
  barbers: Map<number, BarberPaceSummary>;
  barberServiceStats: Map<string, { weightedMin: number; weight: number }>;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function serviceComboKey(barberId: number, serviceIds: number[]): string {
  const sorted = [...serviceIds]
    .filter((id) => Number.isFinite(id) && id > 0)
    .sort((a, b) => a - b);
  return `${barberId}:${sorted.join(",")}`;
}

export function parseServiceIds(raw: unknown): number[] {
  if (Array.isArray(raw)) {
    return raw.map((x) => Number(x)).filter((n) => Number.isFinite(n) && n > 0);
  }
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed
          .map((x) => Number(x))
          .filter((n) => Number.isFinite(n) && n > 0);
      }
    } catch {
      return [];
    }
  }
  return [];
}

/**
 * Learns each barber's real cutting pace (overall and per service combo)
 * using recency-weighted completed cuts with outlier filtering and
 * Empirical Bayes shrinkage toward shop / menu defaults.
 */
export function buildPaceProfile(
  samples: CompletedCutSample[],
  now: number
): ShopPaceProfile {
  const MS_PER_DAY = 86_400_000;
  const DECAY_DAYS = 21; // ~14.5-day half-life so pace adapts continuously day by day
  const PRIOR_WEIGHT = 3.0;

  let shopWeightedRatio = 0;
  let shopWeight = 0;
  let totalSamples = 0;

  const barberAgg = new Map<
    number,
    {
      weightedRatio: number;
      weightedActual: number;
      weight: number;
      count: number;
    }
  >();
  const barberServiceStats = new Map<
    string,
    { weightedMin: number; weight: number }
  >();

  for (const sample of samples) {
    const actualMin = (sample.completedAt - sample.startedAt) / 60_000;
    const plannedMin = Math.max(5, sample.plannedMin || 30);

    // Filter out accidental instant taps (<3m) or forgotten overnight tickets (>3x planned or >180m)
    if (
      !Number.isFinite(actualMin) ||
      actualMin < 3 ||
      actualMin > Math.max(180, plannedMin * 3)
    ) {
      continue;
    }

    const ratio = clamp(actualMin / plannedMin, 0.35, 2.5);
    const ageDays = Math.max(0, (now - sample.completedAt) / MS_PER_DAY);
    const weight = Math.exp(-ageDays / DECAY_DAYS);

    totalSamples += 1;
    shopWeightedRatio += ratio * weight;
    shopWeight += weight;

    const prevB = barberAgg.get(sample.barberId) ?? {
      weightedRatio: 0,
      weightedActual: 0,
      weight: 0,
      count: 0,
    };
    prevB.weightedRatio += ratio * weight;
    prevB.weightedActual += actualMin * weight;
    prevB.weight += weight;
    prevB.count += 1;
    barberAgg.set(sample.barberId, prevB);

    if (sample.serviceIds.length > 0) {
      const key = serviceComboKey(sample.barberId, sample.serviceIds);
      const prevS = barberServiceStats.get(key) ?? {
        weightedMin: 0,
        weight: 0,
      };
      prevS.weightedMin += actualMin * weight;
      prevS.weight += weight;
      barberServiceStats.set(key, prevS);
    }
  }

  const shopPaceFactor = clamp(
    (shopWeightedRatio + PRIOR_WEIGHT * 1.0) / (shopWeight + PRIOR_WEIGHT),
    0.45,
    2.2
  );

  const barbers = new Map<number, BarberPaceSummary>();
  for (const [barberId, agg] of barberAgg.entries()) {
    const paceFactor = clamp(
      (agg.weightedRatio + PRIOR_WEIGHT * shopPaceFactor) /
        (agg.weight + PRIOR_WEIGHT),
      0.45,
      2.2
    );
    barbers.set(barberId, {
      paceFactor,
      avgActualMin:
        agg.count > 0 && agg.weight > 0
          ? Math.round(agg.weightedActual / agg.weight)
          : null,
      sampleCount: agg.count,
    });
  }

  return {
    shopPaceFactor,
    totalSamples,
    barbers,
    barberServiceStats,
  };
}

/**
 * Predicts how many minutes a booking will realistically take for a given barber
 * and service combo, falling back smoothly to barber pace -> shop pace -> menu duration.
 */
export function predictBookingDurationMin(
  plannedMin: number,
  barberId: number | null,
  serviceIds: number[],
  profile: ShopPaceProfile,
  workingBarberIds?: number[]
): number {
  const baseMin = Math.max(5, plannedMin || 30);

  if (barberId != null) {
    const bPace =
      profile.barbers.get(barberId)?.paceFactor ?? profile.shopPaceFactor;
    const priorMin = baseMin * bPace;
    if (serviceIds.length > 0) {
      const key = serviceComboKey(barberId, serviceIds);
      const stat = profile.barberServiceStats.get(key);
      if (stat && stat.weight > 0) {
        const SERVICE_PRIOR_WEIGHT = 2.5;
        const blended =
          (stat.weightedMin + SERVICE_PRIOR_WEIGHT * priorMin) /
          (stat.weight + SERVICE_PRIOR_WEIGHT);
        return Math.max(5, Math.round(blended));
      }
    }
    return Math.max(5, Math.round(priorMin));
  }

  let avgFactor = profile.shopPaceFactor;
  if (workingBarberIds && workingBarberIds.length > 0) {
    const sum = workingBarberIds.reduce(
      (acc, id) =>
        acc + (profile.barbers.get(id)?.paceFactor ?? profile.shopPaceFactor),
      0
    );
    avgFactor = sum / workingBarberIds.length;
  }
  return Math.max(5, Math.round(baseMin * avgFactor));
}

export interface TicketWaitEstimate {
  estimatedWaitMin: number;
  predictedDurationMin: number;
}

export interface QueueSimulationResult {
  ticketWaitMap: Map<number, TicketWaitEstimate>;
  barberWaitMap: Map<number, number>;
  newWalkInWaitMin: number;
}

/**
 * Simulates the live multi-chair queue in FIFO order using learned barber pace
 * and per-service cutting times to produce realistic ETAs for every waiting ticket,
 * each barber chair, and a new walk-in joining now.
 */
export function simulateQueueWaitTimes(input: {
  barbers: BarberWithStatus[];
  queue: Booking[];
  defaultDurationMin: number;
  paceProfile: ShopPaceProfile;
}): QueueSimulationResult {
  const { barbers, queue, defaultDurationMin, paceProfile } = input;
  const chairFreeAtMin = new Map<number, number>();
  const onDutyBarbers = barbers.filter(
    (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
  );

  for (const barber of onDutyBarbers) {
    if (barber.currentJob) {
      chairFreeAtMin.set(barber.id, Math.max(0, barber.remainingMin));
    } else if (barber.dutyStatus === "busy" || barber.isBusy) {
      const pace = barber.paceFactor ?? paceProfile.shopPaceFactor;
      chairFreeAtMin.set(
        barber.id,
        Math.max(5, Math.round(Math.max(10, defaultDurationMin) * pace * 0.5))
      );
    } else if (barber.dutyStatus === "break") {
      chairFreeAtMin.set(barber.id, 10);
    } else {
      chairFreeAtMin.set(barber.id, 0);
    }
  }

  const workingBarbers = onDutyBarbers.filter(
    (b) => b.dutyStatus !== "break" && b.dutyStatus !== "on_leave"
  );
  const workingIds = workingBarbers.map((b) => b.id);
  const assignmentPool =
    workingBarbers.length > 0 ? workingBarbers : onDutyBarbers;

  const ticketWaitMap = new Map<number, TicketWaitEstimate>();

  for (const ticket of queue) {
    if (ticket.barberId != null && chairFreeAtMin.has(ticket.barberId)) {
      const waitMin = chairFreeAtMin.get(ticket.barberId) ?? 0;
      const predDur = predictBookingDurationMin(
        ticket.totalDurationMin,
        ticket.barberId,
        ticket.serviceIds,
        paceProfile
      );
      chairFreeAtMin.set(ticket.barberId, waitMin + predDur);
      ticketWaitMap.set(ticket.id, {
        estimatedWaitMin: Math.max(0, Math.round(waitMin)),
        predictedDurationMin: predDur,
      });
    } else if (assignmentPool.length > 0) {
      let chosen = assignmentPool[0];
      let minFree = chairFreeAtMin.get(chosen.id) ?? 0;
      for (let i = 1; i < assignmentPool.length; i++) {
        const candidate = assignmentPool[i];
        const freeAt = chairFreeAtMin.get(candidate.id) ?? 0;
        if (freeAt < minFree) {
          chosen = candidate;
          minFree = freeAt;
        }
      }
      const predDur = predictBookingDurationMin(
        ticket.totalDurationMin,
        chosen.id,
        ticket.serviceIds,
        paceProfile
      );
      chairFreeAtMin.set(chosen.id, minFree + predDur);
      ticketWaitMap.set(ticket.id, {
        estimatedWaitMin: Math.max(0, Math.round(minFree)),
        predictedDurationMin: predDur,
      });
    } else {
      const predDur = predictBookingDurationMin(
        ticket.totalDurationMin,
        null,
        ticket.serviceIds,
        paceProfile,
        workingIds
      );
      ticketWaitMap.set(ticket.id, {
        estimatedWaitMin: 0,
        predictedDurationMin: predDur,
      });
    }
  }

  const barberWaitMap = new Map<number, number>();
  for (const barber of barbers) {
    barberWaitMap.set(
      barber.id,
      Math.max(0, Math.round(chairFreeAtMin.get(barber.id) ?? 0))
    );
  }

  let newWalkInWaitMin = 0;
  if (workingBarbers.length > 0) {
    newWalkInWaitMin = Math.min(
      ...workingBarbers.map((b) => chairFreeAtMin.get(b.id) ?? 0)
    );
  }

  return {
    ticketWaitMap,
    barberWaitMap,
    newWalkInWaitMin: Math.max(0, Math.round(newWalkInWaitMin)),
  };
}

export interface BarberStatusLogSample {
  barberId: number;
  status: BarberDutyStatus;
  startedAt: number;
  endedAt: number | null;
}

const MYT_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function toMytDateKey(ms: number): string {
  const d = new Date(ms + MYT_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatMytShortDate(dateKey: string): string {
  const parts = dateKey.split("-");
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(monthIdx) || !Number.isFinite(day)) return dateKey;
  return `${day} ${SHORT_MONTHS[monthIdx] ?? parts[1]}`;
}

function mytDayStartMs(ms: number): number {
  const d = new Date(ms + MYT_OFFSET_MS);
  return (
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) -
    MYT_OFFSET_MS
  );
}

function overlapMinutes(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number
): number {
  const start = Math.max(aStart, bStart);
  const end = Math.min(aEnd, bEnd);
  return end > start ? (end - start) / 60_000 : 0;
}

/**
 * Builds per-barber owner analytics covering day-by-day cutting speed trends
 * (improving vs getting slower), break durations, and leave days.
 */
export function buildBarberProgressReports(input: {
  barbers: BarberWithStatus[];
  samples: CompletedCutSample[];
  statusLogs: BarberStatusLogSample[];
  now: number;
  startOfDayMs: number;
}): BarberProgressReport[] {
  const { barbers, samples, statusLogs, now, startOfDayMs } = input;
  const thirtyDaysAgoMs = now - 30 * DAY_MS;
  const sevenDaysAgoMs = now - 7 * DAY_MS;
  const sixtyDaysAgoMs = now - 60 * DAY_MS;
  const todayKey = toMytDateKey(now);

  // Filter valid timed cuts once and group by barber
  const cutsByBarber = new Map<
    number,
    Array<{ actualMin: number; plannedMin: number; completedAt: number }>
  >();
  for (const s of samples) {
    const actualMin = (s.completedAt - s.startedAt) / 60_000;
    const plannedMin = Math.max(5, s.plannedMin || 30);
    if (
      !Number.isFinite(actualMin) ||
      actualMin < 3 ||
      actualMin > Math.max(180, plannedMin * 3)
    ) {
      continue;
    }
    const list = cutsByBarber.get(s.barberId) ?? [];
    list.push({ actualMin, plannedMin, completedAt: s.completedAt });
    cutsByBarber.set(s.barberId, list);
  }

  // Group status logs by barber
  const logsByBarber = new Map<number, BarberStatusLogSample[]>();
  for (const log of statusLogs) {
    const list = logsByBarber.get(log.barberId) ?? [];
    list.push(log);
    logsByBarber.set(log.barberId, list);
  }

  return barbers.map((barber) => {
    const cuts = (cutsByBarber.get(barber.id) ?? []).sort(
      (a, b) => a.completedAt - b.completedAt
    );

    let avgCutMin: number | null = null;
    let paceVsMenuPct: number | null = null;
    let recentAvgCutMin: number | null = null;
    let priorAvgCutMin: number | null = null;
    let trendDeltaMin: number | null = null;
    let trend: BarberProgressReport["trend"] = "insufficient";
    const dailyProgress: BarberDailyCutProgress[] = [];

    if (cuts.length > 0) {
      let weightedActual = 0;
      let weightedPlanned = 0;
      let totalWeight = 0;

      const dayMap = new Map<
        string,
        { cuts: number; sumActual: number; sumPlanned: number }
      >();

      for (const c of cuts) {
        const ageDays = Math.max(0, (now - c.completedAt) / DAY_MS);
        const w = Math.exp(-ageDays / 21);
        weightedActual += c.actualMin * w;
        weightedPlanned += c.plannedMin * w;
        totalWeight += w;

        const key = toMytDateKey(c.completedAt);
        const prevDay = dayMap.get(key) ?? {
          cuts: 0,
          sumActual: 0,
          sumPlanned: 0,
        };
        prevDay.cuts += 1;
        prevDay.sumActual += c.actualMin;
        prevDay.sumPlanned += c.plannedMin;
        dayMap.set(key, prevDay);
      }

      if (totalWeight > 0) {
        avgCutMin = Math.round(weightedActual / totalWeight);
        if (weightedPlanned > 0) {
          paceVsMenuPct = Math.round(
            (weightedActual / weightedPlanned - 1) * 100
          );
        }
      }

      const sortedDays = Array.from(dayMap.entries()).sort(([a], [b]) =>
        a.localeCompare(b)
      );
      for (const [dateKey, agg] of sortedDays.slice(-7)) {
        dailyProgress.push({
          dateKey,
          label: formatMytShortDate(dateKey),
          cuts: agg.cuts,
          avgMin: Math.round(agg.sumActual / agg.cuts),
          plannedAvgMin: Math.round(agg.sumPlanned / agg.cuts),
        });
      }

      const recent7 = cuts.filter((c) => c.completedAt >= sevenDaysAgoMs);
      const older60 = cuts.filter(
        (c) => c.completedAt < sevenDaysAgoMs && c.completedAt >= sixtyDaysAgoMs
      );

      const meanActual = (arr: typeof cuts): number =>
        arr.reduce((sum, c) => sum + c.actualMin, 0) / arr.length;

      if (recent7.length > 0 && older60.length > 0) {
        recentAvgCutMin = Math.round(meanActual(recent7) * 10) / 10;
        priorAvgCutMin = Math.round(meanActual(older60) * 10) / 10;
      } else if (sortedDays.length >= 2) {
        const splitIdx = Math.floor(sortedDays.length / 2);
        const priorDays = new Set(
          sortedDays.slice(0, splitIdx).map(([k]) => k)
        );
        const priorCuts = cuts.filter((c) =>
          priorDays.has(toMytDateKey(c.completedAt))
        );
        const recentCuts = cuts.filter(
          (c) => !priorDays.has(toMytDateKey(c.completedAt))
        );
        if (priorCuts.length > 0 && recentCuts.length > 0) {
          priorAvgCutMin = Math.round(meanActual(priorCuts) * 10) / 10;
          recentAvgCutMin = Math.round(meanActual(recentCuts) * 10) / 10;
        }
      } else if (cuts.length >= 4) {
        const half = Math.floor(cuts.length / 2);
        priorAvgCutMin = Math.round(meanActual(cuts.slice(0, half)) * 10) / 10;
        recentAvgCutMin = Math.round(meanActual(cuts.slice(half)) * 10) / 10;
      }

      if (recentAvgCutMin !== null && priorAvgCutMin !== null) {
        trendDeltaMin =
          Math.round((recentAvgCutMin - priorAvgCutMin) * 10) / 10;
        if (trendDeltaMin <= -2) {
          trend = "improving";
        } else if (trendDeltaMin >= 2) {
          trend = "slower";
        } else {
          trend = "steady";
        }
      }
    }

    // Break & leave attendance metrics
    const bLogs = logsByBarber.get(barber.id) ?? [];
    let todayBreakMinRaw = 0;
    let todayBreakCount = 0;
    let monthBreakMinRaw = 0;
    let monthBreakCount = 0;
    let activeBreakMin: number | null = null;

    const monthLeaveDates = new Set<string>();
    const totalLeaveDates = new Set<string>();

    for (const log of bLogs) {
      if (log.status === "break") {
        // Cap forgotten overnight open breaks at 12 hours
        const effectiveEnd = Math.min(
          log.endedAt ?? now,
          log.startedAt + 12 * 3_600_000
        );
        if (effectiveEnd <= log.startedAt) continue;

        const mOverlap = overlapMinutes(
          log.startedAt,
          effectiveEnd,
          thirtyDaysAgoMs,
          now
        );
        if (mOverlap > 0) {
          monthBreakMinRaw += mOverlap;
          monthBreakCount += 1;
        }

        const tOverlap = overlapMinutes(
          log.startedAt,
          effectiveEnd,
          startOfDayMs,
          now
        );
        if (tOverlap > 0) {
          todayBreakMinRaw += tOverlap;
          todayBreakCount += 1;
        }

        if (log.endedAt === null && barber.dutyStatus === "break") {
          activeBreakMin = Math.max(
            1,
            Math.round((effectiveEnd - log.startedAt) / 60_000)
          );
        }
      } else if (log.status === "on_leave") {
        // Cap open leave spans at 60 days per log entry
        const effectiveEnd = Math.min(
          log.endedAt ?? now,
          now,
          log.startedAt + 60 * DAY_MS
        );
        if (effectiveEnd < log.startedAt) continue;
        let cursor = mytDayStartMs(log.startedAt);
        const lastDayStart = mytDayStartMs(effectiveEnd);
        while (cursor <= lastDayStart) {
          const dayKey = toMytDateKey(cursor);
          totalLeaveDates.add(dayKey);
          const dayEndMs = cursor + DAY_MS - 1;
          if (dayEndMs >= thirtyDaysAgoMs) {
            monthLeaveDates.add(dayKey);
          }
          cursor += DAY_MS;
        }
      }
    }

    // Legacy fallback if barber is already marked on_leave without a log entry yet
    if (barber.dutyStatus === "on_leave" && !totalLeaveDates.has(todayKey)) {
      totalLeaveDates.add(todayKey);
      monthLeaveDates.add(todayKey);
    }

    const todayBreakMin = Math.round(todayBreakMinRaw);
    const monthBreakMin = Math.round(monthBreakMinRaw);
    const avgBreakMin =
      monthBreakCount > 0 ? Math.round(monthBreakMinRaw / monthBreakCount) : null;

    return {
      barberId: barber.id,
      barberName: barber.name,
      specialty: barber.specialty,
      avatarUrl: barber.avatarUrl,
      dutyStatus: barber.dutyStatus,
      avgCutMin,
      recentAvgCutMin,
      priorAvgCutMin,
      trendDeltaMin,
      trend,
      paceVsMenuPct,
      timedCutsCount: cuts.length,
      dailyProgress,
      todayBreakMin,
      todayBreakCount,
      monthBreakMin,
      monthBreakCount,
      avgBreakMin,
      activeBreakMin,
      monthLeaveDays: monthLeaveDates.size,
      totalLeaveDays: totalLeaveDates.size,
    };
  });
}
