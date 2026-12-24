"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  Clock,
  Scissors,
  Volume2,
  VolumeX,
  Music,
  Maximize2,
  Minimize2,
  SkipForward,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";
import { TopNav } from "@/components/TopNav";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { isWithinWorkingHours } from "@/lib/hours";
import type { Booking } from "@/lib/types";

interface YTPlayer {
  loadVideoById: (videoId: string) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (e: { target: YTPlayer }) => void;
            onStateChange?: (e: { data: number; target: YTPlayer }) => void;
          };
        }
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export default function TenantDisplayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { state, loading, notFound, connected } = useLiveShopState(slug);
  const [origin, setOrigin] = useState("https://www.barbers.com.my");
  const [muted, setMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState("");
  const [dateText, setDateText] = useState("");

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const relatedQueueRef = useRef<string[]>([]);
  const playedIdsRef = useRef<Set<string>>(new Set());
  const currentVideoIdRef = useRef<string>("");
  const prevActiveIdsRef = useRef<Set<number> | null>(null);

  const playCallChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const playTone = (freq: number, startOffset: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.15, now + startOffset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur);
      };
      playTone(880, 0, 0.25);
      playTone(1318.5, 0.16, 0.45);
      setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 900);
    } catch {
      // AudioContext blocked or unavailable
    }
  }, []);

  const speakCallout = useCallback((job: Booking) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      const spokenTicket = job.ticketCode.replace(/([A-Za-z])(\d)/g, "$1 $2");
      const hasBarber =
        job.barberName &&
        job.barberName !== "Any Barber" &&
        job.barberName !== "Unassigned";
      const phrase = hasBarber
        ? `Queue number ${spokenTicket}, ${job.customerName}, please proceed to ${job.barberName}'s chair.`
        : `Queue number ${spokenTicket}, ${job.customerName}, please proceed to the barber chair.`;
      const utterance = new SpeechSynthesisUtterance(phrase);
      utterance.lang = "en-US";
      utterance.rate = 0.95;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
    } catch {
      // SpeechSynthesis blocked or unavailable
    }
  }, []);

  useEffect(() => {
    if (!state) return;
    const currentIds = new Set(state.activeJobs.map((j) => j.id));
    if (prevActiveIdsRef.current === null) {
      prevActiveIdsRef.current = currentIds;
      return;
    }
    const newlyStarted = state.activeJobs.filter(
      (j) => !prevActiveIdsRef.current!.has(j.id)
    );
    prevActiveIdsRef.current = currentIds;
    if (newlyStarted.length > 0 && !muted) {
      playCallChime();
      if (state.settings.voiceCalloutEnabled) {
        setTimeout(() => {
          if (typeof window !== "undefined" && "speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            for (const job of newlyStarted) {
              speakCallout(job);
            }
          }
        }, 650);
      }
    }
  }, [state, muted, playCallChime, speakCallout]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchRelatedFor = useCallback(async (videoId: string) => {
    try {
      const res = await fetch(
        `/api/youtube/related?v=${encodeURIComponent(videoId)}`
      );
      const data = (await res.json()) as { related?: string[] };
      const fresh = (data.related ?? []).filter(
        (id) => !playedIdsRef.current.has(id)
      );
      relatedQueueRef.current = fresh;
    } catch {
      // Ignore network errors
    }
  }, []);

  const playNextRelated = useCallback(async () => {
    let nextId = relatedQueueRef.current.shift();
    if (!nextId && currentVideoIdRef.current) {
      await fetchRelatedFor(currentVideoIdRef.current);
      nextId = relatedQueueRef.current.shift();
    }
    if (nextId && playerRef.current) {
      playedIdsRef.current.add(nextId);
      currentVideoIdRef.current = nextId;
      playerRef.current.loadVideoById(nextId);
      void fetchRelatedFor(nextId);
    }
  }, [fetchRelatedFor]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      queueMicrotask(() => setOrigin(window.location.origin));
    }
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString("en-MY", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
      setDateText(
        now.toLocaleDateString("en-MY", {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1_000);
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      clearInterval(t);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  const configuredVideoId = state
    ? extractYouTubeVideoId(state.settings.youtubeUrl)
    : "";

  // Initialize YouTube IFrame API & react to song changes from Admin
  useEffect(() => {
    if (!configuredVideoId || !playerContainerRef.current) return;

    const initOrLoad = () => {
      if (!window.YT?.Player || !playerContainerRef.current) return;

      if (playerRef.current) {
        if (currentVideoIdRef.current !== configuredVideoId) {
          currentVideoIdRef.current = configuredVideoId;
          playedIdsRef.current = new Set([configuredVideoId]);
          playerRef.current.loadVideoById(configuredVideoId);
          void fetchRelatedFor(configuredVideoId);
        }
        return;
      }

      currentVideoIdRef.current = configuredVideoId;
      playedIdsRef.current = new Set([configuredVideoId]);
      void fetchRelatedFor(configuredVideoId);

      playerRef.current = new window.YT.Player(playerContainerRef.current, {
        videoId: configuredVideoId,
        playerVars: {
          autoplay: 1,
          mute: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            if (muted) e.target.mute();
            else e.target.unMute();
          },
          onStateChange: (e) => {
            // 0 = YT.PlayerState.ENDED -> auto-play next related song
            if (e.data === 0) {
              void playNextRelated();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initOrLoad();
      return;
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    window.onYouTubeIframeAPIReady = initOrLoad;
    if (!existingScript) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
  }, [configuredVideoId, fetchRelatedFor, muted, playNextRelated]);

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (playerRef.current) {
      if (nextMuted) playerRef.current.mute();
      else playerRef.current.unMute();
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if fullscreen blocked
    }
  };

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F2] p-6 text-center text-stone-800">
        <h1 className="text-xl font-semibold text-stone-900">
          Shop Not Found
        </h1>
        <Link
          href="/"
          className="mt-5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white"
        >
          Return to Barbers
        </Link>
      </div>
    );
  }

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-800">
        <TopNav slug={slug} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-xs text-stone-500">
          Loading Queue Board...
        </div>
      </div>
    );
  }

  const blockReason = getShopBlockReason(state.settings);
  if (blockReason !== null) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-800">
        <TopNav
          slug={slug}
          shopName={state.settings.shopName}
          logoUrl={state.settings.logoUrl}
          plan={state.settings.plan}
          trialEndsAt={state.settings.trialEndsAt}
          connected={connected}
        />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <h1 className="text-base font-semibold text-stone-900">
              {blockReason === "trial_expired"
                ? "7-Day Free Trial Expired"
                : blockReason === "subscription_pending"
                  ? "Subscription Payment Required"
                  : "Monthly Subscription Expired"}
            </h1>
            <p className="mt-2 text-xs text-stone-500">
              {blockReason === "trial_expired"
                ? `The free trial for ${state.settings.shopName} has ended. Please subscribe to a package to re-enable your TV Queue Board.`
                : `Please activate or renew your ${state.settings.shopName} subscription to continue displaying the live TV Queue Board.`}
            </p>
            <Link
              href={`/s/${slug}/billing?upgrade=pro`}
              className="mt-5 inline-flex rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Subscribe / Renew Package
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-800">
        <TopNav
          slug={slug}
          shopName={state.settings.shopName}
          logoUrl={state.settings.logoUrl}
          plan={state.settings.plan}
          trialEndsAt={state.settings.trialEndsAt}
          connected={connected}
        />
        <div className="mx-auto max-w-md px-4 py-20 text-center">
          <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <h1 className="text-base font-semibold text-stone-900">
              TV Queue Board Requires Pro Plan
            </h1>
            <p className="mt-2 text-xs text-stone-500">
              Your shop is currently on the Starter plan. Upgrade to Pro to
              unlock the Lobby TV Queue Board &amp; YouTube Ambience player.
            </p>
            <Link
              href={`/s/${slug}/billing`}
              className="mt-5 inline-flex rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Upgrade to Pro
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { settings, barbers, queue } = state;
  const onDuty = barbers.filter((b) => b.isOnDuty);
  const qrUrl = `${origin}/s/${slug}`;
  const isShopOpen = isWithinWorkingHours(settings.openTime, settings.closeTime);

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
      {!isFullscreen && (
        <TopNav
          slug={slug}
          shopName={settings.shopName}
          logoUrl={settings.logoUrl}
          plan={settings.plan}
          trialEndsAt={settings.trialEndsAt}
          connected={connected}
        />
      )}

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:py-8 2xl:max-w-[1600px]">
        {/* TV Header Bar: Shop Identity + Live Time & Date */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-3.5">
            {settings.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoUrl}
                alt={settings.shopName}
                className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white">
                <Scissors className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-bold tracking-tight text-stone-900 sm:text-lg">
                  {settings.shopName}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    isShopOpen
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  {isShopOpen ? "Open" : "Closed"}
                </span>
              </div>
              <div className="text-xs text-stone-500">
                {settings.openHours}
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#113C2D] sm:text-3xl">
              {clockText || "--:--:--"}
            </div>
            <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 sm:text-sm">
              <Calendar className="h-3.5 w-3.5 text-stone-400" />
              <span>{dateText || "—"}</span>
            </div>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-4 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-semibold uppercase tracking-wider text-stone-900">
                  Now Serving
                </h1>
                {settings.voiceCalloutEnabled && (
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      muted
                        ? "border-stone-200 bg-stone-100 text-stone-500"
                        : "border-emerald-200 bg-emerald-50 text-emerald-700"
                    }`}
                    title={
                      muted
                        ? "Tap Unmute on Shop Ambience to enable chime & voice call-out"
                        : "Voice call-out active"
                    }
                  >
                    {muted ? "Voice Ready (Muted)" : "Voice Call-Out On"}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs text-stone-500">
                  {isShopOpen
                    ? `${onDuty.filter((b) => !b.isBusy).length}/${onDuty.length} Available`
                    : `0/${onDuty.length} • Closed`}
                </span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                  title={isFullscreen ? "Exit Fullscreen" : "Fullscreen TV Mode"}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="h-3.5 w-3.5" />
                      Exit Fullscreen
                    </>
                  ) : (
                    <>
                      <Maximize2 className="h-3.5 w-3.5" />
                      Fullscreen
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {onDuty.map((barber) => (
                <div
                  key={barber.id}
                  className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-700">
                        {barber.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={barber.avatarUrl}
                            alt={barber.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          barber.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="text-base font-semibold text-stone-900">
                          {barber.name}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {barber.specialty}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        !isShopOpen
                          ? "border-stone-200 bg-stone-100 text-stone-500"
                          : barber.isBusy
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {!isShopOpen
                        ? "Off"
                        : barber.isBusy
                          ? "Busy"
                          : "Available"}
                    </span>
                  </div>

                  {!isShopOpen ? (
                    <div className="mt-4 flex h-20 items-center justify-center rounded-lg border border-dashed border-stone-200 bg-stone-50 text-xs font-medium text-stone-500">
                      Shop Closed ({settings.openHours})
                    </div>
                  ) : barber.isBusy && barber.currentJob ? (
                    <div className="mt-4 rounded-lg border border-stone-200 bg-stone-50 p-4">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-2xl font-bold tabular-nums text-[#113C2D]">
                          #{barber.currentJob.ticketCode}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-stone-500">
                          <Clock className="h-3.5 w-3.5" />~
                          {barber.remainingMin}m left
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-stone-900">
                        {barber.currentJob.customerName}
                      </div>
                      <div className="text-xs text-stone-500">
                        {barber.currentJob.serviceNames}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex h-20 items-center justify-center rounded-lg border border-dashed border-stone-200 bg-stone-50 text-xs font-medium text-emerald-700">
                      <Scissors className="mr-2 h-3.5 w-3.5" />
                      Chair Open
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <aside className="space-y-6 lg:col-span-5">
            <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-900">
                  Up Next ({queue.length})
                </h2>
                <span className="text-[11px] text-stone-500">Live Sync</span>
              </div>

              {queue.length === 0 ? (
                <div className="rounded-lg border border-stone-200 bg-stone-50 p-8 text-center text-xs text-stone-500">
                  No waiting queue — scan QR to check in.
                </div>
              ) : (
                <div className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
                  {queue.slice(0, 6).map((ticket, idx) => (
                    <div
                      key={ticket.id}
                      className="flex items-center justify-between bg-white px-4 py-3"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-md border border-stone-200 bg-stone-50 font-mono text-xs font-semibold text-[#113C2D]">
                          #{ticket.ticketCode}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-stone-900">
                            {ticket.customerName}
                          </div>
                          <div className="text-[11px] text-stone-500">
                            {ticket.serviceNames} • {ticket.totalDurationMin}m
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-medium text-stone-700">
                          {ticket.barberName}
                        </div>
                        <div className="font-mono text-[10px] text-stone-400">
                          #{idx + 1}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-5 rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
              <div className="shrink-0 rounded-lg border border-stone-200 bg-white p-2">
                <QRCodeSVG value={qrUrl} size={96} level="M" />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                  Walk-In Check-In
                </div>
                <div className="text-sm font-semibold text-stone-900">
                  Scan QR to Join Queue
                </div>
                <p className="text-xs leading-relaxed text-stone-500">
                  Select your service, view live barber availability, and track
                  your turn from your phone.
                </p>
              </div>
            </div>

            {/* Compact Shop Ambience YouTube Player */}
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-stone-200 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                  <Music className="h-3.5 w-3.5 text-[#113C2D]" />
                  Shop Ambience
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void playNextRelated()}
                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:bg-stone-100"
                    title="Skip to next related song"
                  >
                    <SkipForward className="h-3 w-3" />
                    Next
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    {muted ? (
                      <>
                        <VolumeX className="h-3 w-3 text-rose-600" />
                        Tap to Unmute
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3 text-emerald-700" />
                        Sound On
                      </>
                    )}
                  </button>
                </div>
              </div>
              <div className="aspect-video w-full bg-stone-900">
                <div ref={playerContainerRef} className="h-full w-full" />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
