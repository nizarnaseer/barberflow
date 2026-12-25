"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  Award,
  Calendar,
  Clock,
  Scissors,
  Volume2,
  VolumeX,
  Music,
  Maximize2,
  Minimize2,
  SkipForward,
  ArrowRight,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";
import { TopNav } from "@/components/TopNav";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { isWithinWorkingHours } from "@/lib/hours";
import { useLanguage } from "@/lib/i18n";
import {
  TV_VOICE_STORAGE_KEY,
  buildCalloutPhrase,
  pickBestVoice,
  playDingDongBell,
} from "@/lib/voiceCallout";
import type { Booking } from "@/lib/types";

interface YTPlayer {
  loadVideoById: (videoId: string) => void;
  playVideo?: () => void;
  getPlayerState?: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  getVolume?: () => number;
  setVolume?: (volume: number) => void;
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

type ActiveCallEntry = { job: Booking; expiresAt: number };

export default function TenantDisplayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { t } = useLanguage();
  const { state, loading, notFound, connected } = useLiveShopState(slug);
  const [isCustomerView, setIsCustomerView] = useState(false);
  const [myTicketId, setMyTicketId] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const [origin, setOrigin] = useState("https://www.barbers.com.my");
  const [muted, setMuted] = useState(false);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState("");
  const [dateText, setDateText] = useState("");
  const [calledQueue, setCalledQueue] = useState<ActiveCallEntry[]>([]);
  const [activeCallIndex, setActiveCallIndex] = useState(0);
  const [serviceSlide, setServiceSlide] = useState(0);
  const [queuePage, setQueuePage] = useState(0);
  const [chairPage, setChairPage] = useState(0);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const relatedQueueRef = useRef<string[]>([]);
  const playedIdsRef = useRef<Set<string>>(new Set());
  const currentVideoIdRef = useRef<string>("");
  const prevActiveIdsRef = useRef<Set<number> | null>(null);
  const audioUnlockedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);
  const preferredVoiceRef = useRef("");
  const duckFadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const duckRestoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const duckSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chimeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preDuckVolumeRef = useRef<number | null>(null);
  const announcementGenRef = useRef(0);
  const autoUnmutePendingRef = useRef(false);
  const autoplayCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    const fromSettings = state?.settings.voiceCalloutVoice?.trim() ?? "";
    if (fromSettings) {
      preferredVoiceRef.current = fromSettings;
      return;
    }
    try {
      const saved = window.localStorage.getItem(TV_VOICE_STORAGE_KEY) ?? "";
      preferredVoiceRef.current = saved;
    } catch {
      preferredVoiceRef.current = "";
    }
  }, [state?.settings.voiceCalloutVoice]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    // Warm up voices list so Chrome loads natural/Google voices before the first call-out
    const synth = window.speechSynthesis;
    const warmUp = () => {
      void synth.getVoices();
    };
    warmUp();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", warmUp);
    } else {
      synth.onvoiceschanged = warmUp;
    }
    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", warmUp);
      } else if (synth.onvoiceschanged === warmUp) {
        synth.onvoiceschanged = null;
      }
    };
  }, []);

  const getOrCreateAudioContext = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const unlockBrowserAudio = useCallback(() => {
    if (typeof window === "undefined") return;
    try {
      const ctx = getOrCreateAudioContext();
      if (ctx && !audioUnlockedRef.current) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(0);
        osc.stop(ctx.currentTime + 0.02);
      }
      audioUnlockedRef.current = true;
    } catch {
      // Ignore if AudioContext blocked
    }
  }, [getOrCreateAudioContext]);

  const rampYouTubeVolume = useCallback(
    (targetVol: number, durationMs: number) => {
      if (duckFadeTimerRef.current) {
        clearInterval(duckFadeTimerRef.current);
        duckFadeTimerRef.current = null;
      }
      const player = playerRef.current;
      if (!player || typeof player.setVolume !== "function") return;

      const clampedTarget = Math.max(0, Math.min(100, Math.round(targetVol)));
      let startVol = clampedTarget;
      try {
        startVol =
          typeof player.getVolume === "function"
            ? player.getVolume()
            : clampedTarget > 50
              ? 10
              : 100;
      } catch {
        startVol = clampedTarget > 50 ? 10 : 100;
      }

      if (Math.abs(startVol - clampedTarget) <= 1 || durationMs <= 0) {
        try {
          player.setVolume(clampedTarget);
        } catch {
          // Ignore YT API errors
        }
        return;
      }

      const steps = 10;
      const stepMs = Math.max(20, Math.round(durationMs / steps));
      let step = 0;

      duckFadeTimerRef.current = setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        const eased =
          progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const nextVol = Math.round(
          startVol + (clampedTarget - startVol) * eased
        );
        try {
          playerRef.current?.setVolume?.(nextVol);
        } catch {
          // Ignore YT API errors
        }
        if (step >= steps && duckFadeTimerRef.current) {
          clearInterval(duckFadeTimerRef.current);
          duckFadeTimerRef.current = null;
        }
      }, stepMs);
    },
    []
  );

  const duckMusicForAnnouncement = useCallback((): boolean => {
    if (duckRestoreTimerRef.current) {
      clearTimeout(duckRestoreTimerRef.current);
      duckRestoreTimerRef.current = null;
    }
    if (duckSafetyTimerRef.current) {
      clearTimeout(duckSafetyTimerRef.current);
      duckSafetyTimerRef.current = null;
    }

    const player = playerRef.current;
    if (!player) return false;
    try {
      const playerIsMuted =
        typeof player.isMuted === "function"
          ? player.isMuted()
          : mutedRef.current;
      if (playerIsMuted) {
        return false;
      }
      if (preDuckVolumeRef.current === null) {
        const cur =
          typeof player.getVolume === "function" ? player.getVolume() : 100;
        preDuckVolumeRef.current = cur > 5 ? cur : 100;
      }
      const targetVol = Math.max(
        5,
        Math.round(preDuckVolumeRef.current * 0.5)
      );
      rampYouTubeVolume(targetVol, 500);
      return true;
    } catch {
      return false;
    }
  }, [rampYouTubeVolume]);

  const restoreMusicAfterAnnouncement = useCallback(
    (gen: number) => {
      if (gen !== announcementGenRef.current) return;
      if (duckSafetyTimerRef.current) {
        clearTimeout(duckSafetyTimerRef.current);
        duckSafetyTimerRef.current = null;
      }
      if (duckRestoreTimerRef.current) {
        clearTimeout(duckRestoreTimerRef.current);
      }
      duckRestoreTimerRef.current = setTimeout(() => {
        duckRestoreTimerRef.current = null;
        if (gen !== announcementGenRef.current) return;
        const restoreTarget = preDuckVolumeRef.current ?? 100;
        preDuckVolumeRef.current = null;
        const player = playerRef.current;
        if (player) {
          let playerIsMuted = mutedRef.current;
          try {
            if (typeof player.isMuted === "function") {
              playerIsMuted = player.isMuted();
            }
          } catch {
            // Fall back to mutedRef
          }
          if (!playerIsMuted) {
            rampYouTubeVolume(restoreTarget, 700);
          }
        }
      }, 350);
    },
    [rampYouTubeVolume]
  );

  const playCallChime = useCallback((): number => {
    try {
      const ctx = getOrCreateAudioContext();
      if (!ctx) return 1000;
      return playDingDongBell(ctx);
    } catch {
      return 1000;
    }
  }, [getOrCreateAudioContext]);

  const announceCallouts = useCallback(
    (jobs: Booking[], speakVoice: boolean) => {
      if (jobs.length === 0) return;

      announcementGenRef.current += 1;
      const gen = announcementGenRef.current;

      if (chimeTimerRef.current) {
        clearTimeout(chimeTimerRef.current);
        chimeTimerRef.current = null;
      }
      if (speechTimerRef.current) {
        clearTimeout(speechTimerRef.current);
        speechTimerRef.current = null;
      }
      if (repeatTimerRef.current) {
        clearTimeout(repeatTimerRef.current);
        repeatTimerRef.current = null;
      }

      const didDuck = duckMusicForAnnouncement();
      const preChimeDelayMs = didDuck ? 600 : 0;

      // Safety fallback: guarantee music volume restores even if speech onend never fires
      duckSafetyTimerRef.current = setTimeout(() => {
        restoreMusicAfterAnnouncement(gen);
      }, 25_000);

      const runRound = (round: 1 | 2) => {
        if (gen !== announcementGenRef.current) return;

        const chimeLeadMs = playCallChime();
        let roundDone = false;
        const finishRound = () => {
          if (roundDone || gen !== announcementGenRef.current) return;
          roundDone = true;
          if (repeatTimerRef.current) {
            clearTimeout(repeatTimerRef.current);
            repeatTimerRef.current = null;
          }
          if (round === 1) {
            repeatTimerRef.current = setTimeout(() => {
              repeatTimerRef.current = null;
              runRound(2);
            }, 5_000);
          } else {
            restoreMusicAfterAnnouncement(gen);
          }
        };

        if (!speakVoice) {
          speechTimerRef.current = setTimeout(() => {
            speechTimerRef.current = null;
            finishRound();
          }, 1_200);
          return;
        }

        speechTimerRef.current = setTimeout(() => {
          speechTimerRef.current = null;
          if (gen !== announcementGenRef.current) return;
          if (typeof window === "undefined" || !("speechSynthesis" in window)) {
            finishRound();
            return;
          }

          try {
            const synth = window.speechSynthesis;
            synth.cancel();
            const chosenVoice = pickBestVoice(
              synth.getVoices(),
              preferredVoiceRef.current
            );

            jobs.forEach((job, idx) => {
              const phrase = buildCalloutPhrase(
                job.ticketCode,
                job.customerName,
                job.barberName
              );
              const utterance = new SpeechSynthesisUtterance(phrase);
              if (chosenVoice) {
                utterance.voice = chosenVoice;
              }
              utterance.lang = chosenVoice?.lang || "en-GB";
              utterance.rate = 0.92;
              utterance.pitch = 1.0;
              utterance.volume = 1.0;

              if (idx === jobs.length - 1) {
                utterance.onend = finishRound;
                utterance.onerror = finishRound;
              }
              synth.speak(utterance);
            });

            // Per-round safety fallback in case a browser drops onend
            repeatTimerRef.current = setTimeout(finishRound, 9_000);
          } catch {
            finishRound();
          }
        }, chimeLeadMs);
      };

      chimeTimerRef.current = setTimeout(() => {
        chimeTimerRef.current = null;
        runRound(1);
      }, preChimeDelayMs);
    },
    [duckMusicForAnnouncement, playCallChime, restoreMusicAfterAnnouncement]
  );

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
    if (newlyStarted.length > 0) {
      queueMicrotask(() => {
        const now = Date.now();
        const newIds = new Set(newlyStarted.map((j) => j.id));
        setCalledQueue((prev) => {
          const stillValid = prev.filter(
            (entry) => entry.expiresAt > now && !newIds.has(entry.job.id)
          );
          const fresh: ActiveCallEntry[] = newlyStarted.map((job) => ({
            job,
            expiresAt: now + 60_000,
          }));
          return [...fresh, ...stillValid];
        });
        setActiveCallIndex(0);
        const onDutyList = state.barbers.filter(
          (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
        );
        if (onDutyList.length > 6 && newlyStarted[0]?.barberId != null) {
          const calledIdx = onDutyList.findIndex(
            (b) => b.id === newlyStarted[0].barberId
          );
          if (calledIdx >= 0) {
            setChairPage(Math.floor(calledIdx / 6));
          }
        }
      });

      if (!voiceMuted && !isCustomerView) {
        announceCallouts(
          newlyStarted,
          Boolean(state.settings.voiceCalloutEnabled)
        );
      }
    }
  }, [state, voiceMuted, isCustomerView, announceCallouts]);

  useEffect(() => {
    if (calledQueue.length === 0) return;

    const expiryTimer = setInterval(() => {
      const now = Date.now();
      setCalledQueue((prev) => {
        const next = prev.filter((entry) => entry.expiresAt > now);
        return next.length === prev.length ? prev : next;
      });
    }, 1_000);

    const rotateTimer =
      calledQueue.length > 1
        ? setInterval(() => {
            setActiveCallIndex((i) => i + 1);
          }, 5_000)
        : null;

    return () => {
      clearInterval(expiryTimer);
      if (rotateTimer) clearInterval(rotateTimer);
    };
  }, [calledQueue.length]);

  useEffect(() => {
    const onUserGesture = () => {
      unlockBrowserAudio();
      if (autoUnmutePendingRef.current && playerRef.current) {
        autoUnmutePendingRef.current = false;
        mutedRef.current = false;
        setMuted(false);
        playerRef.current.unMute();
        if (preDuckVolumeRef.current === null) {
          playerRef.current.setVolume?.(100);
        }
        playerRef.current.playVideo?.();
      }
    };
    window.addEventListener("click", onUserGesture);
    window.addEventListener("touchstart", onUserGesture);
    window.addEventListener("keydown", onUserGesture);
    const rotTimer = setInterval(() => {
      setServiceSlide((s) => s + 1);
      setChairPage((p) => p + 1);
    }, 8_000);
    const queueRotTimer = setInterval(() => {
      setQueuePage((p) => p + 1);
    }, 6_000);
    return () => {
      window.removeEventListener("click", onUserGesture);
      window.removeEventListener("touchstart", onUserGesture);
      window.removeEventListener("keydown", onUserGesture);
      clearInterval(rotTimer);
      clearInterval(queueRotTimer);
      if (autoplayCheckTimerRef.current)
        clearTimeout(autoplayCheckTimerRef.current);
      if (duckFadeTimerRef.current) clearInterval(duckFadeTimerRef.current);
      if (duckRestoreTimerRef.current)
        clearTimeout(duckRestoreTimerRef.current);
      if (duckSafetyTimerRef.current) clearTimeout(duckSafetyTimerRef.current);
      if (chimeTimerRef.current) clearTimeout(chimeTimerRef.current);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
      if (repeatTimerRef.current) clearTimeout(repeatTimerRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, [unlockBrowserAudio]);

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
      queueMicrotask(() => {
        setOrigin(window.location.origin);
        try {
          const urlParams = new URLSearchParams(window.location.search);
          const customerFromUrl =
            urlParams.get("mode") === "customer" ||
            urlParams.get("qr") === "1";
          const customerFromSession =
            sessionStorage.getItem(`barbers_qr_mode_${slug}`) === "1";
          if (customerFromUrl || customerFromSession) {
            sessionStorage.setItem(`barbers_qr_mode_${slug}`, "1");
            setIsCustomerView(true);
          }
          const savedTicket = localStorage.getItem(`barbers_ticket_${slug}`);
          if (savedTicket) {
            const parsed = Number(savedTicket);
            if (Number.isFinite(parsed) && parsed > 0) {
              setMyTicketId(parsed);
            }
          }
        } catch {
          // Ignore storage errors
        }
      });
    }
    const updateClock = () => {
      const now = new Date();
      setNowMs(now.getTime());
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
  }, [slug]);

  const configuredVideoId = state
    ? extractYouTubeVideoId(state.settings.youtubeUrl)
    : "";

  // Initialize YouTube IFrame API & react to song changes from Admin
  useEffect(() => {
    if (isCustomerView || !configuredVideoId || !playerContainerRef.current)
      return;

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
          mute: 0,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            if (mutedRef.current) {
              e.target.mute();
            } else {
              e.target.unMute();
              e.target.setVolume?.(100);
              e.target.playVideo?.();
              if (autoplayCheckTimerRef.current) {
                clearTimeout(autoplayCheckTimerRef.current);
              }
              autoplayCheckTimerRef.current = setTimeout(() => {
                autoplayCheckTimerRef.current = null;
                if (mutedRef.current) return;
                const playerState = e.target.getPlayerState?.();
                // 1 = PLAYING, 3 = BUFFERING; if browser blocked unmuted autoplay, play muted and auto-unmute on first tap/click
                if (playerState !== 1 && playerState !== 3) {
                  e.target.mute();
                  e.target.playVideo?.();
                  autoUnmutePendingRef.current = true;
                  mutedRef.current = true;
                  setMuted(true);
                }
              }, 900);
            }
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
  }, [isCustomerView, configuredVideoId, fetchRelatedFor, playNextRelated]);

  const handleToggleMute = () => {
    autoUnmutePendingRef.current = false;
    const nextMuted = !muted;
    setMuted(nextMuted);
    mutedRef.current = nextMuted;
    if (!nextMuted) {
      unlockBrowserAudio();
    }
    if (playerRef.current) {
      if (nextMuted) {
        playerRef.current.mute();
      } else {
        playerRef.current.unMute();
        if (preDuckVolumeRef.current === null) {
          playerRef.current.setVolume?.(100);
        }
        playerRef.current.playVideo?.();
      }
    }
  };

  const toggleFullscreen = async () => {
    unlockBrowserAudio();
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
        <TopNav slug={slug} customerMode={isCustomerView} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-xs text-stone-500">
          {t(
            "Loading Queue Board...",
            "Memuatkan Papan Giliran...",
            "வரிசை பலகை ஏற்றப்படுகிறது..."
          )}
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
          customerMode={isCustomerView}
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
          customerMode={isCustomerView}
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

  const { settings, barbers, queue, services } = state;
  const onDuty = barbers.filter(
    (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
  );
  const qrUrl = `${origin}/s/${slug}?qr=1#book-now`;
  const isShopOpen = isWithinWorkingHours(settings.openTime, settings.closeTime);
  const activeServicesList = (services ?? []).filter((s) => s.isActive);
  const totalSlides = Math.max(1, Math.ceil(activeServicesList.length / 3));
  const activeSlideIndex = serviceSlide % totalSlides;
  const visibleServices = activeServicesList.slice(
    activeSlideIndex * 3,
    activeSlideIndex * 3 + 3
  );

  const QUEUE_PAGE_SIZE = 3;
  const totalQueuePages = Math.max(1, Math.ceil(queue.length / QUEUE_PAGE_SIZE));
  const activeQueuePage = queuePage % totalQueuePages;
  const queueStartIndex = activeQueuePage * QUEUE_PAGE_SIZE;
  const visibleQueue = queue.slice(
    queueStartIndex,
    queueStartIndex + QUEUE_PAGE_SIZE
  );

  const CHAIRS_PER_PAGE = 6;
  const totalChairPages = Math.max(1, Math.ceil(onDuty.length / CHAIRS_PER_PAGE));
  const activeChairPage = chairPage % totalChairPages;
  const chairStartIndex = activeChairPage * CHAIRS_PER_PAGE;
  const visibleBarbers = onDuty.slice(
    chairStartIndex,
    chairStartIndex + CHAIRS_PER_PAGE
  );
  const isThreeColChairs = visibleBarbers.length > 4 || onDuty.length > 4;

  const currentCalledEntry =
    calledQueue.length > 0
      ? calledQueue[activeCallIndex % calledQueue.length]
      : null;
  const calledJob = currentCalledEntry?.job ?? null;
  const activeCalledIds = new Set(calledQueue.map((c) => c.job.id));

  if (isCustomerView) {
    const freeBarbersList = barbers.filter(
      (b) => b.isOnDuty && b.dutyStatus === "available" && !b.isBusy
    );
    const freeBarbersCount = freeBarbersList.length;
    const workingBarbers = barbers.filter(
      (b) =>
        b.isOnDuty &&
        b.dutyStatus !== "break" &&
        b.dutyStatus !== "on_leave"
    );
    const busyRemaining = workingBarbers
      .filter((b) => b.isBusy)
      .map((b) => b.remainingMin);
    const minBusyRemaining =
      freeBarbersCount > 0
        ? 0
        : busyRemaining.length > 0
          ? Math.min(...busyRemaining)
          : 0;

    const getAnyBarberWaitMin = (sharedAhead: typeof queue): number => {
      if (sharedAhead.length < freeBarbersCount) return 0;
      const aheadDur = sharedAhead.reduce(
        (sum, b) => sum + b.totalDurationMin,
        0
      );
      return (
        minBusyRemaining +
        Math.round(aheadDur / Math.max(1, workingBarbers.length))
      );
    };

    const getTicketEstWaitMin = (idx: number): number => {
      const ticket = queue[idx];
      if (!ticket) return 0;
      if (typeof ticket.estimatedWaitMin === "number") {
        return ticket.estimatedWaitMin;
      }
      if (ticket.barberId) {
        const assignedBarber = barbers.find((b) => b.id === ticket.barberId);
        const aheadSameBarber = queue
          .slice(0, idx)
          .filter((b) => b.barberId === ticket.barberId);
        const aheadDur = aheadSameBarber.reduce(
          (sum, b) => sum + b.totalDurationMin,
          0
        );
        return (
          (assignedBarber?.isBusy ? assignedBarber.remainingMin : 0) + aheadDur
        );
      }
      const sharedAhead = queue
        .slice(0, idx)
        .filter((b) => b.barberId === null);
      return getAnyBarberWaitMin(sharedAhead);
    };

    const newWalkInWaitMin =
      typeof state.learnedNewWalkInWaitMin === "number"
        ? state.learnedNewWalkInWaitMin
        : getAnyBarberWaitMin(queue.filter((b) => b.barberId === null));

    const formatEstTime = (waitMin: number): string | null => {
      if (!nowMs || waitMin <= 0) return null;
      return new Date(nowMs + waitMin * 60_000).toLocaleTimeString("en-MY", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    };

    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
        <TopNav
          slug={slug}
          shopName={settings.shopName}
          logoUrl={settings.logoUrl}
          plan={settings.plan}
          trialEndsAt={settings.trialEndsAt}
          connected={connected}
          customerMode
        />

        <main className="mx-auto max-w-2xl space-y-5 px-4 pt-6 pb-16 sm:px-6">
          {/* Live Queue Summary Card */}
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4 sm:p-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-[#113C2D] text-white">
                  {settings.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={settings.logoUrl}
                      alt={settings.shopName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Scissors className="h-5 w-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="truncate text-base font-bold text-stone-900 sm:text-lg">
                      {settings.shopName}
                    </h1>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        isShopOpen
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-rose-200 bg-rose-50 text-rose-700"
                      }`}
                    >
                      {isShopOpen
                        ? t("Open Now", "Dibuka", "திறந்துள்ளது")
                        : t("Closed", "Tutup", "மூடப்பட்டுள்ளது")}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-500">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    <span>
                      {t("Live Sync", "Segerak Langsung", "நேரடி ஒத்திசைவு")}
                    </span>
                    {clockText && (
                      <>
                        <span>•</span>
                        <span className="font-mono tabular-nums">{clockText}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 divide-x divide-stone-100">
              <div className="p-3 text-center sm:p-4">
                <div className="text-xl font-bold tabular-nums text-stone-900">
                  {queue.length}
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-stone-500">
                  {t("In Queue", "Dalam Giliran", "வரிசையில்")}
                </div>
              </div>
              <div className="p-3 text-center sm:p-4">
                <div
                  className={`text-xl font-bold tabular-nums ${
                    isShopOpen && freeBarbersCount > 0
                      ? "text-emerald-700"
                      : "text-stone-700"
                  }`}
                >
                  {isShopOpen ? freeBarbersCount : 0}
                  <span className="text-xs font-medium text-stone-400">
                    /{onDuty.length}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-stone-500">
                  {t(
                    "Available Barber",
                    "Barber Tersedia",
                    "காலி சிகை அலங்காரர்"
                  )}
                </div>
              </div>
              <div className="p-3 text-center sm:p-4">
                <div
                  className={`text-base font-bold tabular-nums sm:text-xl ${
                    !isShopOpen
                      ? "text-stone-400"
                      : newWalkInWaitMin <= 0
                        ? "text-emerald-700"
                        : "text-[#113C2D]"
                  }`}
                >
                  {!isShopOpen
                    ? t("Closed", "Tutup", "மூடல்")
                    : newWalkInWaitMin <= 0
                      ? t("Ready now", "Sedia", "இப்போது தயார்")
                      : `~${newWalkInWaitMin}m`}
                </div>
                <div className="mt-0.5 text-[11px] leading-tight text-stone-500">
                  {t("Est. Wait", "Angg. Tunggu", "சுமார் நேரம்")}
                </div>
              </div>
            </div>
          </section>

          {/* Up Next Queue (Full Waiting List with Wait & ETA) */}
          <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="mb-4 border-b border-stone-100 pb-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-stone-900">
                  {t("Up Next", "Giliran Seterusnya", "அடுத்த வரிசை")} (
                  {queue.length})
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
                  <Clock className="h-3.5 w-3.5" />
                  {t("Live ETA", "Anggaran Masa", "நேரடி கணிப்பு")}
                </span>
              </div>
              <p className="mt-1 text-xs text-stone-500">
                {t(
                  "Estimated wait times update live so you can plan when to arrive at the shop.",
                  "Anggaran masa menunggu dikemas kini secara langsung supaya anda boleh rancang masa tiba ke kedai.",
                  "நீங்கள் எப்போது கடைக்கு வரலாம் என திட்டமிட காத்திருப்பு நேரம் நேரடியாக புதுப்பிக்கப்படும்."
                )}
              </p>
              {(state.learnedSamplesTotal ?? 0) >= 3 && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-0.5 text-[10px] font-medium text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  {t(
                    `Smart ETA • Learned from ${state.learnedSamplesTotal} real cuts`,
                    `ETA Pintar • Dipelajari daripada ${state.learnedSamplesTotal} guntingan sebenar`,
                    `ஸ்மார்ட் நேரம் • ${state.learnedSamplesTotal} உண்மையான சேவைகளிலிருந்து கணிப்பு`
                  )}
                </div>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-8 text-center">
                <div className="text-sm font-semibold text-stone-800">
                  {t(
                    "No waiting queue right now",
                    "Tiada giliran menunggu buat masa ini",
                    "தற்போது வரிசை எதுவும் இல்லை"
                  )}
                </div>
                <p className="mt-1 text-xs text-stone-500">
                  {t(
                    "Walk right in or grab your ticket online now.",
                    "Terus masuk atau ambil tiket giliran anda sekarang.",
                    "நேரடியாக வரலாம் அல்லது இப்போதே டிக்கெட் எடுக்கலாம்."
                  )}
                </p>
                <Link
                  href={`/s/${slug}?scroll=book`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                >
                  {t(
                    "Check In Now",
                    "Daftar Masuk Sekarang",
                    "இப்போது பதிவு செய்யவும்"
                  )}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="space-y-2.5">
                {queue.map((ticket, idx) => {
                  const estMin = getTicketEstWaitMin(idx);
                  const estTime = isShopOpen ? formatEstTime(estMin) : null;
                  const isMine = myTicketId !== null && ticket.id === myTicketId;
                  return (
                    <div
                      key={ticket.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition ${
                        isMine
                          ? "border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-400/40"
                          : idx === 0
                            ? "border-[#113C2D]/30 bg-[#113C2D]/[0.04]"
                            : "border-stone-200/80 bg-stone-50/50"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex h-10 min-w-[3.25rem] shrink-0 items-center justify-center rounded-lg px-2 font-mono text-sm font-bold tabular-nums sm:text-base ${
                            isMine || idx === 0
                              ? "bg-[#113C2D] text-white"
                              : "border border-stone-200 bg-white text-[#113C2D]"
                          }`}
                        >
                          #{ticket.ticketCode}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-stone-900 sm:text-base">
                              {ticket.customerName}
                            </span>
                            {isMine && (
                              <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                {t("Your Ticket", "Tiket Anda", "உங்கள் டிக்கெட்")}
                              </span>
                            )}
                            {!isMine && idx === 0 && (
                              <span className="shrink-0 rounded-full bg-[#113C2D] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                {t("Next Up", "Seterusnya", "அடுத்தது")}
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-stone-500">
                            {ticket.serviceNames} • {ticket.totalDurationMin}m
                          </div>
                          <div className="mt-0.5 text-[11px] font-medium text-stone-600">
                            {ticket.barberId
                              ? ticket.barberName
                              : t(
                                  "Any Barber",
                                  "Mana-mana Barber",
                                  "எந்த சிகை அலங்காரரும்"
                                )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div
                          className={`text-xs font-bold tabular-nums sm:text-sm ${
                            estMin <= 0 ? "text-emerald-700" : "text-[#113C2D]"
                          }`}
                        >
                          {estMin <= 0
                            ? t("Up Next", "Seterusnya", "அடுத்தது")
                            : `~${estMin} ${t("min", "min", "நிமிடம்")}`}
                        </div>
                        {estTime && (
                          <div className="font-mono text-[11px] font-medium tabular-nums text-stone-600">
                            ~{estTime}
                          </div>
                        )}
                        <div className="font-mono text-[10px] text-stone-400">
                          #{idx + 1}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Bottom Check-In CTA */}
          <section className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
            <div>
              <div className="text-sm font-semibold text-stone-900">
                {t(
                  "Ready to get in line?",
                  "Sedia untuk masuk giliran?",
                  "வரிசையில் சேர தயாரா?"
                )}
              </div>
              <p className="mt-0.5 text-xs text-stone-500">
                {t(
                  "Pick your service and preferred barber to receive a live queue ticket.",
                  "Pilih servis dan barber pilihan anda untuk terima tiket giliran langsung.",
                  "சேவை மற்றும் சிகை அலங்காரரைத் தேர்ந்தெடுத்து நேரடி டிக்கெட் பெறுங்கள்."
                )}
              </p>
            </div>
            <Link
              href={`/s/${slug}?scroll=book`}
              className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] sm:w-auto"
            >
              {t("Check In Now", "Daftar Masuk Sekarang", "இப்போது பதிவு செய்யவும்")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F7F6F2] text-stone-900 lg:h-screen lg:overflow-hidden">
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

      {/* Animated Floating "Now Calling" Announcement Banner (zero layout shift) */}
      {calledJob && (
        <div
          className={`pointer-events-none fixed inset-x-4 z-40 mx-auto max-w-5xl ${
            isFullscreen ? "top-4" : "top-20"
          }`}
        >
          <div
            key={calledJob.id}
            className="tv-call-slide tv-sheen-layer flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-[#113C2D] px-8 py-5 text-white shadow-2xl ring-2 ring-emerald-400/50"
          >
            <div className="flex flex-wrap items-center gap-4 sm:gap-5">
              <span className="rounded-full bg-emerald-400/20 px-3.5 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-emerald-300">
                Now Calling
              </span>
              {calledQueue.length > 1 && (
                <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold tabular-nums text-white">
                  {(activeCallIndex % calledQueue.length) + 1} /{" "}
                  {calledQueue.length}
                </span>
              )}
              <span className="font-mono text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl xl:text-5xl">
                #{calledJob.ticketCode}
              </span>
              <span className="text-2xl font-semibold text-white/95 sm:text-3xl">
                {calledJob.customerName}
              </span>
            </div>
            <div className="text-base font-medium text-emerald-200 sm:text-lg xl:text-xl">
              Please proceed to{" "}
              <span className="font-bold text-white">
                {calledJob.barberName &&
                calledJob.barberName !== "Any Barber" &&
                calledJob.barberName !== "Unassigned"
                  ? `${calledJob.barberName}'s chair`
                  : "the barber chair"}
              </span>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:px-8 xl:gap-4 xl:px-10 xl:py-4">
        {/* TV Header Bar: Shop Identity + Live Time & Date */}
        <header className="tv-fade-up flex shrink-0 flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200/90 bg-white px-5 py-3 shadow-xs">
          <div className="flex items-center gap-3.5">
            {settings.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoUrl}
                alt={settings.shopName}
                className="h-11 w-11 shrink-0 rounded-xl border border-stone-200 object-cover xl:h-12 xl:w-12"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white xl:h-12 xl:w-12">
                <Scissors className="h-5 w-5" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-lg font-bold tracking-tight text-stone-900 xl:text-xl">
                  {settings.shopName}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                    isShopOpen
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-stone-200 text-stone-600"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isShopOpen ? "animate-pulse bg-emerald-600" : "bg-stone-500"
                    }`}
                  />
                  {isShopOpen ? "Open" : "Closed"}
                </span>
              </div>
              <div className="mt-0.5 text-xs font-medium text-stone-500">
                {settings.openHours}
                {settings.tagline ? ` • ${settings.tagline}` : ""}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <div className="text-right">
              <div className="font-mono text-2xl font-bold leading-none tabular-nums text-[#113C2D] sm:text-3xl xl:text-4xl">
                {clockText || "--:--:--"}
              </div>
              <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 sm:text-sm">
                <Calendar className="h-3.5 w-3.5 text-stone-400" />
                <span>{dateText || "—"}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-12 xl:gap-5">
          {/* LEFT: Barber Chairs + Signature Services & Loyalty Showcase */}
          <section className="flex min-h-0 flex-col gap-3.5 lg:col-span-7 xl:col-span-8">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-2.5">
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-bold uppercase tracking-[0.12em] text-stone-900 xl:text-xl">
                  Now Serving
                </h1>
                {settings.voiceCalloutEnabled && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        unlockBrowserAudio();
                        setVoiceMuted((prev) => !prev);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider transition ${
                        voiceMuted
                          ? "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                      title={
                        voiceMuted
                          ? "Click to unmute queue chime & voice call-out"
                          : "Voice call-out active (independent of YouTube music mute). Click to mute."
                      }
                    >
                      {voiceMuted ? (
                        <>
                          <VolumeX className="h-3 w-3" />
                          Voice Muted — Tap to Enable
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" />
                          Voice Call-Out On
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                {totalChairPages > 1 && (
                  <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                    Chairs {chairStartIndex + 1}–
                    {Math.min(chairStartIndex + CHAIRS_PER_PAGE, onDuty.length)}{" "}
                    of {onDuty.length}
                  </span>
                )}
                <span className="font-mono text-xs font-medium text-stone-600 xl:text-sm">
                  {isShopOpen
                    ? `${onDuty.filter((b) => !b.isBusy && b.dutyStatus !== "break").length}/${onDuty.length} Available`
                    : `0/${onDuty.length} • Closed`}
                </span>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-xs transition hover:bg-stone-100"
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

            <div
              className={`grid min-h-0 flex-1 auto-rows-fr gap-3.5 overflow-hidden sm:grid-cols-2 ${
                isThreeColChairs ? "lg:grid-cols-3" : ""
              } xl:gap-4`}
            >
              {visibleBarbers.map((barber, idx) => {
                const isJustCalled =
                  barber.currentJob != null &&
                  activeCalledIds.has(barber.currentJob.id);
                const totalDur = Math.max(
                  1,
                  barber.currentJob?.totalDurationMin ??
                    settings.defaultDurationMin ??
                    30
                );
                const progressPct = barber.isBusy
                  ? Math.min(
                      96,
                      Math.max(
                        8,
                        Math.round(
                          ((totalDur - barber.remainingMin) / totalDur) * 100
                        )
                      )
                    )
                  : 0;

                return (
                  <div
                    key={`${activeChairPage}-${barber.id}`}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    className={`tv-fade-up flex flex-col justify-between rounded-3xl border shadow-xs transition-all duration-300 ${
                      isThreeColChairs ? "p-3.5 xl:p-4" : "p-4 xl:p-5"
                    } ${
                      isJustCalled
                        ? "tv-ring-glow border-emerald-500 bg-gradient-to-b from-white to-emerald-50/70"
                        : !isShopOpen
                          ? "border-stone-200 bg-stone-50/70"
                          : barber.isBusy
                            ? "border-rose-200/80 bg-gradient-to-b from-white to-rose-50/50"
                            : barber.dutyStatus === "break"
                              ? "border-amber-200/90 bg-gradient-to-b from-white to-amber-50/60"
                              : "border-emerald-200/90 bg-gradient-to-b from-white to-emerald-50/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-bold ${
                            !isShopOpen
                              ? "bg-stone-200/70 text-stone-600 ring-2 ring-stone-200"
                              : barber.isBusy
                                ? "bg-rose-100 text-rose-900 ring-2 ring-rose-200"
                                : barber.dutyStatus === "break"
                                  ? "bg-amber-100 text-amber-900 ring-2 ring-amber-200"
                                  : "bg-emerald-100 text-emerald-900 ring-2 ring-emerald-200"
                          } ${
                            isThreeColChairs
                              ? "h-10 w-10 xl:h-11 xl:w-11"
                              : "h-11 w-11 xl:h-14 xl:w-14 xl:text-sm"
                          }`}
                        >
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
                        <div className="min-w-0">
                          <div
                            className={`truncate font-bold tracking-tight text-stone-900 ${
                              isThreeColChairs
                                ? "text-sm xl:text-base"
                                : "text-base xl:text-lg"
                            }`}
                          >
                            {barber.name}
                          </div>
                          <div className="truncate text-xs text-stone-500">
                            {barber.specialty}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-xs ${
                          !isShopOpen
                            ? "bg-stone-300 text-stone-700"
                            : barber.isBusy
                              ? "bg-rose-600 text-white"
                              : barber.dutyStatus === "break"
                                ? "bg-amber-500 text-white"
                                : "bg-emerald-600 text-white"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            !isShopOpen
                              ? "bg-stone-500"
                              : barber.isBusy || barber.dutyStatus !== "break"
                                ? "animate-pulse bg-white"
                                : "bg-white"
                          }`}
                        />
                        {!isShopOpen
                          ? "Off"
                          : barber.isBusy
                            ? "Busy"
                            : barber.dutyStatus === "break"
                              ? "On Break"
                              : "Available"}
                      </span>
                    </div>

                    {!isShopOpen ? (
                      <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-1 text-center">
                        <div className="text-base font-bold text-stone-600">
                          Shop Closed
                        </div>
                        <div className="text-xs font-medium text-stone-500">
                          {settings.openHours}
                        </div>
                      </div>
                    ) : barber.isBusy && barber.currentJob ? (
                      <div className="mt-3 flex flex-1 flex-col justify-center gap-2.5 border-t border-rose-100 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`rounded-xl bg-stone-900 px-3 py-1 font-mono font-bold tabular-nums text-white ${
                              isThreeColChairs
                                ? "text-lg xl:text-xl"
                                : "text-xl xl:text-2xl"
                            }`}
                          >
                            #{barber.currentJob.ticketCode}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-rose-700">
                            <Clock className="h-3.5 w-3.5" />~
                            {barber.remainingMin}m left
                          </span>
                        </div>
                        <div>
                          <div
                            className={`truncate font-bold text-stone-900 ${
                              isThreeColChairs
                                ? "text-base xl:text-lg"
                                : "text-lg xl:text-xl"
                            }`}
                          >
                            {barber.currentJob.customerName}
                          </div>
                          <div className="truncate text-xs text-stone-600 xl:text-sm">
                            {barber.currentJob.serviceNames}
                          </div>
                        </div>
                        {/* Sleek animated haircut progress bar */}
                        <div className="h-2 w-full overflow-hidden rounded-full bg-rose-100">
                          <div
                            style={{ width: `${progressPct}%` }}
                            className="tv-sheen-layer h-full rounded-full bg-rose-600 transition-all duration-1000 ease-out"
                          />
                        </div>
                      </div>
                    ) : barber.isBusy ? (
                      <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-600/15 text-rose-700">
                          <Scissors className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-base font-bold text-rose-900 xl:text-lg">
                            Serving Customer
                          </div>
                          <div className="text-xs font-medium text-rose-700/80">
                            Chair Currently Busy
                          </div>
                        </div>
                      </div>
                    ) : barber.dutyStatus === "break" ? (
                      <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-700">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-base font-bold text-amber-900 xl:text-lg">
                            On Break
                          </div>
                          <div className="text-xs font-medium text-amber-700/80">
                            Back Soon
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 flex flex-1 flex-col items-center justify-center gap-2 text-center">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700">
                          <Scissors className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="text-base font-bold text-emerald-900 xl:text-lg">
                            Chair Open
                          </div>
                          <div className="text-xs font-medium text-emerald-700/80">
                            Walk-In Welcome
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Luxury Rotating Signature Services & Loyalty Showcase (permanently visible above fold) */}
            {visibleServices.length > 0 && (
              <div className="tv-sheen-layer shrink-0 overflow-hidden rounded-3xl bg-[#113C2D] text-white shadow-sm">
                <div className="px-5 py-3.5 xl:px-6 xl:py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-2.5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                        Signature Services Menu
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-white/95">
                        Crafted precision grooming at {settings.shopName}
                      </div>
                    </div>
                    {settings.loyaltyEnabled && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-100">
                        <Award className="h-3.5 w-3.5 text-emerald-300" />
                        <span>
                          Loyalty: Collect{" "}
                          <strong className="text-white">
                            {settings.loyaltyStampsRequired || 5}
                          </strong>{" "}
                          cuts →{" "}
                          <strong className="text-white">
                            {settings.loyaltyRewardLabel ||
                              "RM 10 Off Your Next Cut"}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div
                    key={activeSlideIndex}
                    className="tv-fade-up mt-3 grid gap-2.5 sm:grid-cols-3"
                  >
                    {visibleServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 backdrop-blur-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="truncate text-sm font-semibold text-white">
                            {svc.name}
                          </div>
                          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-emerald-300">
                            {settings.currency} {svc.price}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-white/65">
                          {svc.category || "Haircut"} • {svc.durationMin} min
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 8s hairline rotation progress indicator */}
                <div className="h-1 w-full bg-white/10">
                  <div
                    key={activeSlideIndex}
                    className="tv-progress-line h-full w-full bg-emerald-400"
                  />
                </div>
              </div>
            )}
          </section>

          {/* RIGHT: Big Readable Up Next Queue (3 per page) + Walk-In QR + Auto-Sizing Shop Ambience */}
          <aside className="flex min-h-0 flex-col gap-3.5 lg:col-span-5 xl:col-span-4">
            <div className="flex shrink-0 flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white p-4 shadow-xs transition-all duration-300 xl:p-5">
              <div className="mb-3 flex shrink-0 items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-stone-900">
                  Up Next ({queue.length})
                </h2>
                <div className="flex items-center gap-2">
                  {totalQueuePages > 1 && (
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-stone-600">
                      {queueStartIndex + 1}–
                      {Math.min(queueStartIndex + QUEUE_PAGE_SIZE, queue.length)}{" "}
                      of {queue.length}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                    Live Sync
                  </span>
                </div>
              </div>

              {queue.length === 0 ? (
                <div className="rounded-2xl bg-stone-50 px-4 py-4 text-center text-sm text-stone-500">
                  No waiting queue — scan QR below to check in.
                </div>
              ) : (
                <div
                  className={`space-y-2.5 overflow-hidden ${
                    totalQueuePages > 1 ? "min-h-[234px]" : ""
                  }`}
                >
                  {visibleQueue.map((ticket, idx) => {
                    const globalIdx = queueStartIndex + idx;
                    return (
                      <div
                        key={`${activeQueuePage}-${ticket.id}`}
                        style={{ animationDelay: `${idx * 55}ms` }}
                        className={`tv-fade-up flex items-center justify-between rounded-2xl border px-3.5 py-2.5 transition ${
                          globalIdx === 0
                            ? "border-[#113C2D]/30 bg-[#113C2D]/[0.05]"
                            : "border-stone-200/80 bg-stone-50/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className={`flex h-10 min-w-[3.25rem] shrink-0 items-center justify-center rounded-xl px-2.5 font-mono text-base font-bold tabular-nums xl:text-lg ${
                              globalIdx === 0
                                ? "bg-[#113C2D] text-white"
                                : "border border-stone-200 bg-white text-[#113C2D]"
                            }`}
                          >
                            #{ticket.ticketCode}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-base font-bold text-stone-900 xl:text-lg">
                                {ticket.customerName}
                              </span>
                              {globalIdx === 0 && (
                                <span className="shrink-0 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                                  Next Up
                                </span>
                              )}
                            </div>
                            <div className="truncate text-xs text-stone-500 xl:text-sm">
                              {ticket.serviceNames} • {ticket.totalDurationMin}m
                            </div>
                          </div>
                        </div>
                        <div className="ml-2 shrink-0 text-right">
                          <div className="text-sm font-semibold text-stone-800">
                            {ticket.barberName}
                          </div>
                          <div className="font-mono text-xs text-stone-400">
                            #{globalIdx + 1}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {totalQueuePages > 1 && (
                <div className="mt-2.5 flex shrink-0 items-center justify-center gap-1.5 pt-0.5">
                  {Array.from({ length: totalQueuePages }).map((_, pageIdx) => (
                    <span
                      key={pageIdx}
                      className={`h-1.5 rounded-full transition-all ${
                        pageIdx === activeQueuePage
                          ? "w-5 bg-[#113C2D]"
                          : "w-1.5 bg-stone-200"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-4 rounded-3xl border border-stone-200/90 bg-white p-3.5 shadow-xs xl:p-4">
              <div className="relative shrink-0 rounded-2xl border border-stone-200 bg-white p-2">
                <span className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 rounded-tl-md border-l-2 border-t-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 rounded-tr-md border-r-2 border-t-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 rounded-bl-md border-b-2 border-l-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 rounded-br-md border-b-2 border-r-2 border-[#113C2D]" />
                <QRCodeSVG value={qrUrl} size={100} level="M" />
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#113C2D]">
                  Walk-In Check-In
                </div>
                <div className="text-base font-bold text-stone-900">
                  Scan QR to Join Queue
                </div>
                <p className="text-xs leading-snug text-stone-500">
                  Pick your service, view live barber status, and track your
                  turn directly on your phone.
                </p>
              </div>
            </div>

            {/* Shop Ambience YouTube Player (auto-grows when queue is short, keeps watchable min floor when long) */}
            <div className="flex min-h-[220px] flex-1 flex-col overflow-hidden rounded-3xl border border-stone-200/90 bg-white shadow-xs transition-all duration-300">
              <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-4 py-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-800">
                  <Music className="h-3.5 w-3.5 text-[#113C2D]" />
                  <span>Shop Ambience</span>
                  {!muted && (
                    <span
                      className="ml-1 inline-flex h-3 items-end gap-[2px]"
                      aria-hidden="true"
                    >
                      <span className="tv-eq-bar h-full w-[2px] rounded-full bg-emerald-600" />
                      <span
                        className="tv-eq-bar h-full w-[2px] rounded-full bg-emerald-600"
                        style={{ animationDelay: "0.25s" }}
                      />
                      <span
                        className="tv-eq-bar h-full w-[2px] rounded-full bg-emerald-600"
                        style={{ animationDelay: "0.45s" }}
                      />
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void playNextRelated()}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[10px] font-medium text-stone-700 transition hover:bg-stone-100"
                    title="Skip to next related song"
                  >
                    <SkipForward className="h-3 w-3" />
                    Next
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleMute}
                    className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[10px] font-medium text-stone-700 transition hover:bg-stone-100"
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
              <div className="min-h-[180px] flex-1 w-full bg-stone-900">
                <div ref={playerContainerRef} className="h-full w-full" />
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
