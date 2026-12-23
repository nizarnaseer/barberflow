"use client";

import { use, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  QrCode,
  Scissors,
  UserCheck,
  Users,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { TopNav } from "@/components/TopNav";
import { QrModal } from "@/components/QrModal";
import type { Booking } from "@/lib/types";

export default function TenantCustomerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { state, loading, notFound, connected, refresh } =
    useLiveShopState(slug);
  const [qrOpen, setQrOpen] = useState(false);

  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedBarberId, setSelectedBarberId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [bookingType, setBookingType] = useState<"walk_in" | "pre_book">("walk_in");
  const [preBookDate, setPreBookDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return tomorrow.toISOString().split("T")[0];
  });
  const [preBookTime, setPreBookTime] = useState("17:00");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myTicketId, setMyTicketId] = useState<number | null>(null);

  const activeServices = useMemo(
    () => (state?.services ?? []).filter((s) => s.isActive),
    [state]
  );

  const onDutyBarbers = useMemo(
    () => (state?.barbers ?? []).filter((b) => b.isOnDuty),
    [state]
  );

  const availableCount = onDutyBarbers.filter((b) => !b.isBusy).length;

  const selectedServices = useMemo(
    () => activeServices.filter((s) => selectedServiceIds.includes(s.id)),
    [activeServices, selectedServiceIds]
  );

  const totalDurationMin = selectedServices.reduce(
    (sum, s) => sum + s.durationMin,
    0
  );
  const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

  const liveTicket: Booking | null = useMemo(() => {
    if (!myTicketId || !state) return null;
    return (
      state.activeJobs.find((b) => b.id === myTicketId) ??
      state.queue.find((b) => b.id === myTicketId) ??
      (state.preBookings ?? []).find((b) => b.id === myTicketId) ??
      state.recentCompleted.find((b) => b.id === myTicketId) ??
      null
    );
  }, [myTicketId, state]);

  const queuePosition = useMemo(() => {
    if (!liveTicket || !state || liveTicket.status !== "waiting") return null;
    const idx = state.queue.findIndex((b) => b.id === liveTicket.id);
    return idx >= 0 ? idx + 1 : null;
  }, [liveTicket, state]);

  const toggleService = (id: number) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedServiceIds.length === 0) {
      setError("Please select at least one service.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!customerPhone.trim()) {
      setError("Please enter your WhatsApp / phone number for queue updates.");
      return;
    }

    let scheduledAt: number | null = null;
    if (bookingType === "pre_book") {
      scheduledAt = new Date(`${preBookDate}T${preBookTime}:00`).getTime();
      if (!Number.isFinite(scheduledAt) || scheduledAt < Date.now()) {
        setError("Please choose a future date and time slot.");
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/s/${slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          marketingOptIn,
          barberId: selectedBarberId,
          serviceIds: selectedServiceIds,
          bookingType,
          scheduledAt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not join queue.");
        return;
      }
      setMyTicketId(data.booking.id);
      setCustomerName("");
      setCustomerPhone("");
      setSelectedServiceIds([]);
      await refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center text-zinc-200">
        <h1 className="text-xl font-semibold text-white">
          Workspace Not Found
        </h1>
        <p className="mt-2 text-xs text-zinc-400">
          No barbershop exists at <span className="font-mono">/s/{slug}</span>.
        </p>
        <Link
          href="/"
          className="mt-5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950"
        >
          Return to BarberFlow
        </Link>
      </div>
    );
  }

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-200">
        <TopNav slug={slug} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-xs text-zinc-500">
          Loading floor status...
        </div>
      </div>
    );
  }

  const { settings, queue } = state;

  return (
    <div className="min-h-screen bg-zinc-950 pb-20 text-zinc-100">
      <TopNav
        slug={slug}
        shopName={settings.shopName}
        logoUrl={settings.logoUrl}
        connected={connected}
        onOpenQr={() => setQrOpen(true)}
      />

      <main className="mx-auto max-w-6xl space-y-12 px-4 pt-8 sm:px-6">
        {/* Header Summary */}
        <section className="flex flex-col justify-between gap-6 border-b border-zinc-800 pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#C8A45D]">
              Walk-In Check-In • {settings.openHours}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {settings.shopName}
            </h1>
            <p className="text-sm leading-relaxed text-zinc-400">
              {settings.tagline}
            </p>
            {(settings.address || settings.phone || settings.ssmNumber) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-zinc-500">
                {settings.address && <span>{settings.address}</span>}
                {settings.phone && <span>Tel: {settings.phone}</span>}
                {settings.ssmNumber && (
                  <span className="font-mono">
                    {settings.ssmName} ({settings.ssmNumber})
                  </span>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2.5 pt-2">
              <a
                href="#book-now"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
              >
                Check In Now
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
              >
                <QrCode className="h-3.5 w-3.5 text-[#C8A45D]" />
                Counter QR
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-zinc-800 rounded-xl border border-zinc-800 bg-zinc-900/40 lg:w-80">
            <div className="p-4 text-center">
              <div className="text-xl font-semibold tabular-nums text-emerald-400">
                {availableCount}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500">Available</div>
            </div>
            <div className="p-4 text-center">
              <div className="text-xl font-semibold tabular-nums text-white">
                {queue.length}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500">In Queue</div>
            </div>
            <div className="p-4 text-center">
              <div className="text-xl font-semibold tabular-nums text-zinc-200">
                {settings.defaultDurationMin}m
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-500">Std Cut</div>
            </div>
          </div>
        </section>

        {/* Live Ticket Tracker */}
        {liveTicket && (
          <section className="rounded-xl border border-emerald-500/30 bg-zinc-900/70 p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Active Queue Ticket
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                    #{liveTicket.ticketCode}
                  </span>
                  <span className="text-sm text-zinc-300">
                    {liveTicket.customerName} — {liveTicket.serviceNames}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Barber:{" "}
                  <span className="text-zinc-200">{liveTicket.barberName}</span>{" "}
                  • Est. {liveTicket.totalDurationMin} min • {settings.currency}{" "}
                  {liveTicket.totalPrice}
                </p>
              </div>

              <div className="flex items-center gap-3">
                {liveTicket.status === "waiting" && (
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Position
                    </div>
                    <div className="font-mono text-xl font-semibold tabular-nums text-white">
                      #{queuePosition ?? "-"}
                    </div>
                  </div>
                )}
                {liveTicket.status === "in_progress" && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                      In Chair
                    </div>
                    <div className="text-xs font-medium text-white">
                      Cut in progress
                    </div>
                  </div>
                )}
                {liveTicket.status === "completed" && (
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 text-center">
                    <div className="text-xs font-medium text-zinc-300">
                      Completed
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setMyTicketId(null)}
                  className="rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
                >
                  Dismiss
                </button>
              </div>
            </div>

            {settings.duitnowQrUrl && (
              <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t border-zinc-800 pt-4 sm:flex-row">
                <div className="text-xs text-zinc-400">
                  Paying via QR? Scan {settings.shopName}&apos;s DuitNow QR for{" "}
                  <span className="font-semibold text-white">
                    {settings.currency} {liveTicket.totalPrice.toFixed(2)}
                  </span>{" "}
                  and show the receipt to your barber.
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.duitnowQrUrl}
                  alt="Shop DuitNow QR"
                  className="h-28 w-28 shrink-0 rounded-lg bg-white object-contain p-1.5"
                />
              </div>
            )}
          </section>
        )}

        {/* Live Barber Floor Status */}
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                Real-Time Availability
              </div>
              <h2 className="mt-1 text-lg font-semibold text-white">
                Barber Floor Status
              </h2>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {onDutyBarbers.map((barber) => (
              <div
                key={barber.id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-xs font-semibold tracking-wider text-zinc-200">
                      {barber.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {barber.name}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {barber.specialty}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      barber.isBusy
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        barber.isBusy ? "bg-rose-400" : "bg-emerald-400"
                      }`}
                    />
                    {barber.isBusy ? "Busy" : "Available"}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-zinc-800/80 pt-3 text-xs">
                  {barber.isBusy && barber.currentJob ? (
                    <>
                      <div className="flex items-center justify-between text-zinc-400">
                        <span>Active</span>
                        <span className="font-mono text-zinc-200">
                          #{barber.currentJob.ticketCode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-zinc-400">
                        <span>Est. free in</span>
                        <span className="font-medium tabular-nums text-[#C8A45D]">
                          ~{barber.remainingMin} min
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-between text-zinc-400">
                      <span>Chair</span>
                      <span className="font-medium text-emerald-400">
                        Ready now
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-zinc-500">
                    <span>Queued</span>
                    <span className="tabular-nums text-zinc-300">
                      {barber.waitingCount}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3-Step Walk-In Check-In */}
        <section
          id="book-now"
          className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 sm:p-8"
        >
          <form onSubmit={handleSubmitBooking} className="space-y-8">
            <div className="flex flex-col justify-between gap-4 border-b border-zinc-800 pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-500">
                  {bookingType === "walk_in"
                    ? "Walk-In Registration"
                    : "Advance Pre-Booking"}
                </div>
                <h2 className="mt-1 text-xl font-semibold text-white">
                  Select Service & Barber
                </h2>
              </div>

              <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                <button
                  type="button"
                  onClick={() => setBookingType("walk_in")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    bookingType === "walk_in"
                      ? "bg-white text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Walk-In Now
                </button>
                <button
                  type="button"
                  onClick={() => setBookingType("pre_book")}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                    bookingType === "pre_book"
                      ? "bg-white text-zinc-950"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  Pre-Book Future Slot
                </button>
              </div>
            </div>

            {bookingType === "pre_book" && (
              <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#C8A45D]">
                  Choose Future Date & Time
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">
                      Date *
                    </label>
                    <input
                      type="date"
                      value={preBookDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setPreBookDate(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-zinc-400">
                      Time Slot *
                    </label>
                    <select
                      value={preBookTime}
                      onChange={(e) => setPreBookTime(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white focus:border-zinc-500 focus:outline-none"
                    >
                      {[
                        "10:00",
                        "10:30",
                        "11:00",
                        "11:30",
                        "12:00",
                        "12:30",
                        "14:00",
                        "14:30",
                        "15:00",
                        "15:30",
                        "16:00",
                        "16:30",
                        "17:00",
                        "17:30",
                        "18:00",
                        "19:00",
                        "20:00",
                        "20:30",
                        "21:00",
                      ].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="text-[11px] text-zinc-500">
                  Automatic WhatsApp/SMS reminders are sent{" "}
                  <span className="text-zinc-300">
                    3 hours, 1 hour, and 30 minutes
                  </span>{" "}
                  before your slot. Slots are held for{" "}
                  <span className="text-zinc-300">
                    {settings.gracePeriodMin} minutes
                  </span>{" "}
                  after your scheduled time.
                </div>
              </div>
            )}

            {/* Step 1: Services */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <Scissors className="h-3.5 w-3.5 text-[#C8A45D]" />
                1. Services
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeServices.map((service) => {
                  const selected = selectedServiceIds.includes(service.id);
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => toggleService(service.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#C8A45D] bg-zinc-900"
                          : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                            {service.category}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-white">
                            {service.name}
                          </div>
                        </div>
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-[#C8A45D] bg-[#C8A45D] text-zinc-950"
                              : "border-zinc-700 text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </div>
                      </div>
                      {service.description && (
                        <p className="mt-2 text-xs leading-relaxed text-zinc-500">
                          {service.description}
                        </p>
                      )}
                      <div className="mt-4 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                        <span className="inline-flex items-center gap-1 tabular-nums text-zinc-400">
                          <Clock className="h-3 w-3" />
                          {service.durationMin} min
                        </span>
                        <span className="font-semibold tabular-nums text-zinc-100">
                          {settings.currency} {service.price}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Barber */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                <UserCheck className="h-3.5 w-3.5 text-[#C8A45D]" />
                2. Barber Preference
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setSelectedBarberId(null)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                    selectedBarberId === null
                      ? "border-[#C8A45D] bg-zinc-900"
                      : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-300">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          First Available
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          Auto-assign shortest wait
                        </div>
                      </div>
                    </div>
                  </div>
                </button>

                {onDutyBarbers.map((barber) => {
                  const selected = selectedBarberId === barber.id;
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => setSelectedBarberId(barber.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#C8A45D] bg-zinc-900"
                          : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-xs font-semibold text-zinc-200">
                            {barber.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-white">
                              {barber.name}
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {barber.specialty}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            barber.isBusy
                              ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                          }`}
                        >
                          {barber.isBusy ? "Busy" : "Available"}
                        </span>
                      </div>

                      <div className="mt-3 text-[11px] tabular-nums text-zinc-400">
                        {barber.isBusy
                          ? `Busy • ~${barber.estimatedWaitMin}m est. wait (${barber.waitingCount} queued)`
                          : barber.waitingCount > 0
                            ? `${barber.waitingCount} queued • ~${barber.estimatedWaitMin}m wait`
                            : "Available immediately"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Details */}
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                3. Guest Details
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-zinc-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. 012-3456789"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:border-zinc-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-zinc-400">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-950 accent-[#C8A45D]"
                />
                <span>
                  Notify me via WhatsApp / SMS when my turn is ready, for
                  pre-booking reminders, and shop promotions.
                </span>
              </label>

              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4 sm:flex-row sm:items-center">
                <div className="space-y-0.5">
                  <div className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Summary
                  </div>
                  <div className="text-sm font-medium tabular-nums text-white">
                    {selectedServices.length > 0
                      ? `${selectedServices.length} service(s) • ${totalDurationMin} min • ${settings.currency} ${totalPrice}`
                      : "Select at least one service"}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || selectedServices.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  {submitting ? "Submitting..." : "Confirm Queue Ticket"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={settings.shopName}
        slug={slug}
      />
    </div>
  );
}
