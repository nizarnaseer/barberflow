import type { BarberWithStatus, Booking } from "./types";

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
