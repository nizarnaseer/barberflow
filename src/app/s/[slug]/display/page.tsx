"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Clock, Scissors } from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { TopNav } from "@/components/TopNav";

export default function TenantDisplayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { state, loading, notFound, connected } = useLiveShopState(slug);
  const [origin, setOrigin] = useState("http://localhost:3005");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 p-6 text-center text-zinc-200">
        <h1 className="text-xl font-semibold text-white">
          Workspace Not Found
        </h1>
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
          Loading Queue Board...
        </div>
      </div>
    );
  }

  const { settings, barbers, queue } = state;
  const onDuty = barbers.filter((b) => b.isOnDuty);
  const qrUrl = `${origin}/s/${slug}`;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <TopNav
        slug={slug}
        shopName={settings.shopName}
        logoUrl={settings.logoUrl}
        connected={connected}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h1 className="text-lg font-semibold uppercase tracking-wider text-white">
                Now Serving
              </h1>
              <span className="font-mono text-xs text-zinc-400">
                {onDuty.filter((b) => !b.isBusy).length}/{onDuty.length}{" "}
                Available
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {onDuty.map((barber) => (
                <div
                  key={barber.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-xs font-semibold text-zinc-200">
                        {barber.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-base font-semibold text-white">
                          {barber.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {barber.specialty}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        barber.isBusy
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {barber.isBusy ? "Busy" : "Available"}
                    </span>
                  </div>

                  {barber.isBusy && barber.currentJob ? (
                    <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-2xl font-semibold tabular-nums text-[#C8A45D]">
                          #{barber.currentJob.ticketCode}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-zinc-400">
                          <Clock className="h-3.5 w-3.5" />~
                          {barber.remainingMin}m left
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-white">
                        {barber.currentJob.customerName}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {barber.currentJob.serviceNames}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex h-20 items-center justify-center rounded-lg border border-dashed border-zinc-800 bg-zinc-950/60 text-xs font-medium text-emerald-400">
                      <Scissors className="mr-2 h-3.5 w-3.5" />
                      Chair Open
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <div className="mb-4 flex items-center justify-between border-b border-zinc-800 pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-white">
                  Up Next ({queue.length})
                </h2>
                <span className="text-[11px] text-zinc-500">Live Sync</span>
              </div>

              {queue.length === 0 ? (
                <div className="rounded-lg border border-zinc-800/60 bg-zinc-950/60 p-8 text-center text-xs text-zinc-500">
                  No waiting queue — scan QR to check in.
                </div>
              ) : (
                <div className="divide-y divide-zinc-800 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                  {queue.slice(0, 6).map((ticket, idx) => (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between px-4 py-3"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-zinc-700 bg-zinc-900 font-mono text-xs font-semibold text-[#C8A45D]">
                          #{ticket.ticketCode}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-white">
                            {ticket.customerName}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {ticket.serviceNames} • {ticket.totalDurationMin}m
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-zinc-200">
                          {ticket.barberName}
                        </div>
                        <div className="font-mono text-[10px] text-zinc-500">
                          #{idx + 1}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-5">
              <div className="shrink-0 rounded-lg bg-white p-2">
                <QRCodeSVG value={qrUrl} size={96} level="M" />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#C8A45D]">
                  Walk-In Check-In
                </div>
                <div className="text-sm font-semibold text-white">
                  Scan QR to Join Queue
                </div>
                <p className="text-xs leading-relaxed text-zinc-400">
                  Select your service, view live barber availability, and track
                  your turn from your phone.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
