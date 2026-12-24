export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function formatTime12h(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 10;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function formatOpenHoursRange(openTime: string, closeTime: string): string {
  return `${formatTime12h(openTime)} – ${formatTime12h(closeTime)}`;
}

export function getMalaysiaMinutes(timestampMs: number): number {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date(timestampMs));
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function isWithinWorkingHours(
  openTime: string,
  closeTime: string,
  timestampMs = Date.now()
): boolean {
  const openMin = toMinutes(openTime || "10:00");
  const closeMin = toMinutes(closeTime || "22:00");
  const currentMin = getMalaysiaMinutes(timestampMs);

  if (closeMin > openMin) {
    return currentMin >= openMin && currentMin < closeMin;
  }
  // Overnight hours (e.g. 14:00 to 02:00)
  return currentMin >= openMin || currentMin < closeMin;
}

export function generateTimeSlots(
  openTime: string,
  closeTime: string,
  stepMin = 30
): string[] {
  const openMin = toMinutes(openTime || "10:00");
  let closeMin = toMinutes(closeTime || "22:00");
  if (closeMin <= openMin) {
    closeMin += 24 * 60;
  }
  const slots: string[] = [];
  for (let m = openMin; m < closeMin; m += stepMin) {
    const wrapped = m % (24 * 60);
    const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
    const mm = String(wrapped % 60).padStart(2, "0");
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

export function getMalaysiaDateKey(timestampMs = Date.now()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date(timestampMs));
}

export function isAfterClosingTime(
  openTime: string,
  closeTime: string,
  timestampMs = Date.now()
): boolean {
  const openMin = toMinutes(openTime || "10:00");
  const closeMin = toMinutes(closeTime || "22:00");
  const currentMin = getMalaysiaMinutes(timestampMs);

  if (closeMin > openMin) {
    return currentMin >= closeMin;
  }
  // Overnight hours (e.g. 14:00 to 02:00)
  return currentMin >= closeMin && currentMin < openMin;
}
