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
  isMuted?: () => boolean;
  getVolume?: () => number;
  setVolume?: (volume: number) => void;
  destroy: () => void;
}

const TV_VOICE_STORAGE_KEY = "barbers_tv_voice_uri";

const ROBOTIC_VOICE_PATTERNS =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak|eloquence|reed|sandy|shelley|eddy|flo|grandma|grandpa|rocko/i;

function scoreVoice(v: SpeechSynthesisVoice): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  const isEn = lang.startsWith("en");
  const isMs = lang.startsWith("ms");

  if ((!isEn && !isMs) || ROBOTIC_VOICE_PATTERNS.test(name)) {
    return -1000;
  }

  let score = isEn ? 20 : 10;

  if (
    isEn &&
    (name.includes("online (natural)") || name.includes("neural"))
  ) {
    score += 120;
    if (/aria|jenny|sonia|libby|ava|andrew|brian|emma/.test(name)) {
      score += 10;
    }
  } else if (name.includes("google uk english female")) {
    score += 110;
  } else if (name.includes("google us english")) {
    score += 105;
  } else if (name.includes("google uk english male")) {
    score += 100;
  } else if (
    isEn &&
    (name.includes("premium") ||
      name.includes("enhanced") ||
      name.includes("siri"))
  ) {
    score += 95;
  } else if (
    /samantha|serena|daniel|karen|moira|tessa|allison|alex|victoria|martha|arthur/.test(
      name
    )
  ) {
    score += 80;
  }

  if (isEn && !v.localService) {
    score += 45;
  }

  if (name.includes("compact")) {
    score -= 30;
  }

  return score;
}

function getCuratedVoices(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice[] {
  const seen = new Set<string>();
  return voices
    .filter((v) => {
      if (scoreVoice(v) < 0 || seen.has(v.voiceURI)) return false;
      seen.add(v.voiceURI);
      return true;
    })
    .sort((a, b) => scoreVoice(b) - scoreVoice(a))
    .slice(0, 12);
}

function pickBestVoice(
  voices: SpeechSynthesisVoice[],
  preferredURI: string
): SpeechSynthesisVoice | null {
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  const curated = getCuratedVoices(voices);
  const englishFirst = curated.find((v) =>
    v.lang.toLowerCase().startsWith("en")
  );
  return englishFirst ?? curated[0] ?? null;
}

function formatSpokenTicket(ticketCode: string): string {
  const trimmed = ticketCode.trim().toUpperCase();
  const match = trimmed.match(/^([A-Z]+)(\d+)$/);
  if (!match) return trimmed.split("").join(" ");
  const [, letters, digits] = match;
  if (digits.startsWith("0") && digits.length === 2) {
    return `${letters}, zero ${digits[1]}`;
  }
  return `${letters} ${parseInt(digits, 10)}`;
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
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [availableVoices, setAvailableVoices] = useState<
    SpeechSynthesisVoice[]
  >([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clockText, setClockText] = useState("");
  const [dateText, setDateText] = useState("");
  const [calledJob, setCalledJob] = useState<Booking | null>(null);
  const [serviceSlide, setServiceSlide] = useState(0);

  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const relatedQueueRef = useRef<string[]>([]);
  const playedIdsRef = useRef<Set<string>>(new Set());
  const currentVideoIdRef = useRef<string>("");
  const prevActiveIdsRef = useRef<Set<number> | null>(null);
  const callTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioUnlockedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mutedRef = useRef(muted);
  const selectedVoiceURIRef = useRef("");
  const duckFadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const duckRestoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const duckSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chimeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const speechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preDuckVolumeRef = useRef<number | null>(null);
  const announcementGenRef = useRef(0);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    selectedVoiceURIRef.current = selectedVoiceURI;
  }, [selectedVoiceURI]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    queueMicrotask(() => {
      try {
        const savedVoice = window.localStorage.getItem(TV_VOICE_STORAGE_KEY);
        if (savedVoice) {
          setSelectedVoiceURI(savedVoice);
          selectedVoiceURIRef.current = savedVoice;
        }
      } catch {
        // Ignore storage errors
      }
    });

    if (!("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const curated = getCuratedVoices(synth.getVoices());
      setAvailableVoices(curated);
    };
    loadVoices();
    const handleVoicesChanged = () => loadVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", handleVoicesChanged);
    } else {
      synth.onvoiceschanged = handleVoicesChanged;
    }
    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", handleVoicesChanged);
      } else if (synth.onvoiceschanged === handleVoicesChanged) {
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
    if (!player || mutedRef.current) return false;
    try {
      if (typeof player.isMuted === "function" && player.isMuted()) {
        return false;
      }
      if (preDuckVolumeRef.current === null) {
        const cur =
          typeof player.getVolume === "function" ? player.getVolume() : 100;
        preDuckVolumeRef.current = cur > 15 ? cur : 100;
      }
      rampYouTubeVolume(10, 300);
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
        if (!mutedRef.current && playerRef.current) {
          rampYouTubeVolume(restoreTarget, 700);
        }
      }, 350);
    },
    [rampYouTubeVolume]
  );

  const playCallChime = useCallback((): number => {
    try {
      const ctx = getOrCreateAudioContext();
      if (!ctx) return 1000;
      const now = ctx.currentTime;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, now);
      compressor.knee.setValueAtTime(12, now);
      compressor.ratio.setValueAtTime(4, now);
      compressor.attack.setValueAtTime(0.005, now);
      compressor.release.setValueAtTime(0.18, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.9, now);
      compressor.connect(master);
      master.connect(ctx.destination);

      const strikeBell = (
        baseFreq: number,
        startOffset: number,
        decaySec: number
      ) => {
        const partials: { ratio: number; gain: number }[] = [
          { ratio: 1, gain: 0.3 },
          { ratio: 2, gain: 0.1 },
          { ratio: 3, gain: 0.035 },
        ];
        for (const p of partials) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(baseFreq * p.ratio, now + startOffset);
          gain.gain.setValueAtTime(0.0001, now + startOffset);
          gain.gain.linearRampToValueAtTime(p.gain, now + startOffset + 0.008);
          gain.gain.exponentialRampToValueAtTime(
            0.0001,
            now + startOffset + decaySec
          );
          osc.connect(gain);
          gain.connect(compressor);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + decaySec + 0.05);
        }
      };

      // Warm concierge / airport two-tone "Ding-Dong" (E5 -> C5)
      strikeBell(659.25, 0.01, 0.95);
      strikeBell(523.25, 0.38, 1.25);
    } catch {
      // AudioContext blocked or unavailable
    }
    return 1000;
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

      const didDuck = duckMusicForAnnouncement();
      const preChimeDelayMs = didDuck ? 340 : 0;

      // Safety fallback: guarantee music volume restores even if speech onend never fires
      duckSafetyTimerRef.current = setTimeout(() => {
        restoreMusicAfterAnnouncement(gen);
      }, 12_000);

      chimeTimerRef.current = setTimeout(() => {
        chimeTimerRef.current = null;
        if (gen !== announcementGenRef.current) return;

        const chimeLeadMs = playCallChime();

        if (!speakVoice) {
          speechTimerRef.current = setTimeout(() => {
            speechTimerRef.current = null;
            restoreMusicAfterAnnouncement(gen);
          }, 1_200);
          return;
        }

        speechTimerRef.current = setTimeout(() => {
          speechTimerRef.current = null;
          if (gen !== announcementGenRef.current) return;
          if (typeof window === "undefined" || !("speechSynthesis" in window)) {
            restoreMusicAfterAnnouncement(gen);
            return;
          }

          try {
            const synth = window.speechSynthesis;
            synth.cancel();
            const chosenVoice = pickBestVoice(
              synth.getVoices(),
              selectedVoiceURIRef.current
            );

            jobs.forEach((job, idx) => {
              const spokenTicket = formatSpokenTicket(job.ticketCode);
              const hasBarber =
                job.barberName &&
                job.barberName !== "Any Barber" &&
                job.barberName !== "Unassigned";
              const phrase = hasBarber
                ? `Queue number ${spokenTicket}, ${job.customerName}. Please proceed to ${job.barberName}'s chair.`
                : `Queue number ${spokenTicket}, ${job.customerName}. Please proceed to the barber chair.`;

              const utterance = new SpeechSynthesisUtterance(phrase);
              if (chosenVoice) {
                utterance.voice = chosenVoice;
              }
              utterance.lang = chosenVoice?.lang || "en-GB";
              utterance.rate = 0.92;
              utterance.pitch = 1.0;
              utterance.volume = 1.0;

              if (idx === jobs.length - 1) {
                utterance.onend = () => restoreMusicAfterAnnouncement(gen);
                utterance.onerror = () => restoreMusicAfterAnnouncement(gen);
              }
              synth.speak(utterance);
            });
          } catch {
            restoreMusicAfterAnnouncement(gen);
          }
        }, chimeLeadMs);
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
      const latestCalled = newlyStarted[0];
      queueMicrotask(() => {
        setCalledJob(latestCalled);
      });
      if (callTimerRef.current) clearTimeout(callTimerRef.current);
      callTimerRef.current = setTimeout(() => {
        setCalledJob((curr) => (curr?.id === latestCalled.id ? null : curr));
      }, 9_000);

      if (!voiceMuted) {
        announceCallouts(
          newlyStarted,
          Boolean(state.settings.voiceCalloutEnabled)
        );
      }
    }
  }, [state, voiceMuted, announceCallouts]);

  const handleTestVoice = useCallback(() => {
    unlockBrowserAudio();
    const firstBarberName =
      state?.barbers.find((b) => b.isOnDuty)?.name ||
      state?.barbers[0]?.name ||
      "Aiman";
    const sampleJob: Booking = {
      id: -1,
      shopId: state?.settings.id ?? 0,
      ticketCode: "A01",
      customerName: "Nizar",
      customerPhone: "",
      marketingOptIn: false,
      barberId: null,
      barberName: firstBarberName,
      serviceIds: [],
      serviceNames: "Classic Haircut",
      totalDurationMin: 30,
      totalPrice: 0,
      bookingType: "walk_in",
      scheduledAt: null,
      depositRef: "",
      styleNote: "",
      loyaltyRewardApplied: false,
      loyaltyDiscountAmount: 0,
      status: "in_progress",
      paymentStatus: "unpaid",
      paymentMethod: "",
      createdAt: 0,
      startedAt: null,
      estimatedEndAt: null,
      completedAt: null,
    };
    announceCallouts([sampleJob], true);
  }, [unlockBrowserAudio, announceCallouts, state?.barbers, state?.settings]);

  useEffect(() => {
    const onFirstGesture = () => {
      unlockBrowserAudio();
    };
    window.addEventListener("click", onFirstGesture, { once: true });
    window.addEventListener("touchstart", onFirstGesture, { once: true });
    window.addEventListener("keydown", onFirstGesture, { once: true });
    const rotTimer = setInterval(() => {
      setServiceSlide((s) => s + 1);
    }, 8_000);
    return () => {
      window.removeEventListener("click", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      clearInterval(rotTimer);
      if (callTimerRef.current) clearTimeout(callTimerRef.current);
      if (duckFadeTimerRef.current) clearInterval(duckFadeTimerRef.current);
      if (duckRestoreTimerRef.current)
        clearTimeout(duckRestoreTimerRef.current);
      if (duckSafetyTimerRef.current) clearTimeout(duckSafetyTimerRef.current);
      if (chimeTimerRef.current) clearTimeout(chimeTimerRef.current);
      if (speechTimerRef.current) clearTimeout(speechTimerRef.current);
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
            if (mutedRef.current) e.target.mute();
            else {
              e.target.unMute();
              e.target.setVolume?.(100);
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
  }, [configuredVideoId, fetchRelatedFor, playNextRelated]);

  const handleToggleMute = () => {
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

  const { settings, barbers, queue, services } = state;
  const onDuty = barbers.filter(
    (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
  );
  const qrUrl = `${origin}/s/${slug}`;
  const isShopOpen = isWithinWorkingHours(settings.openTime, settings.closeTime);
  const activeServicesList = (services ?? []).filter((s) => s.isActive);
  const totalSlides = Math.max(1, Math.ceil(activeServicesList.length / 3));
  const activeSlideIndex = serviceSlide % totalSlides;
  const visibleServices = activeServicesList.slice(
    activeSlideIndex * 3,
    activeSlideIndex * 3 + 3
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F2] text-stone-900">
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

      <main className="mx-auto flex w-full max-w-[1920px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:px-8 xl:px-10 xl:py-6">
        {/* TV Header Bar: Shop Identity + Live Time & Date */}
        <header className="tv-fade-up flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-6 py-4 shadow-xs">
          <div className="flex items-center gap-4">
            {settings.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={settings.logoUrl}
                alt={settings.shopName}
                className="h-12 w-12 shrink-0 rounded-xl border border-stone-200 object-cover xl:h-14 xl:w-14"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#113C2D] text-white xl:h-14 xl:w-14">
                <Scissors className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xl font-bold tracking-tight text-stone-900 xl:text-2xl">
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
              <div className="mt-0.5 text-xs font-medium text-stone-500 xl:text-sm">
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
              <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 sm:text-sm xl:text-base">
                <Calendar className="h-4 w-4 text-stone-400" />
                <span>{dateText || "—"}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Animated "Now Calling" Announcement Banner */}
        {calledJob && (
          <div className="tv-call-slide tv-sheen-layer flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#113C2D] px-6 py-4 text-white shadow-lg">
            <div className="flex flex-wrap items-center gap-4">
              <span className="rounded-md bg-emerald-400/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                Now Calling
              </span>
              <span className="font-mono text-2xl font-bold tabular-nums sm:text-3xl">
                #{calledJob.ticketCode}
              </span>
              <span className="text-lg font-medium text-white/95 sm:text-xl">
                {calledJob.customerName}
              </span>
            </div>
            <div className="text-sm font-medium text-emerald-200 sm:text-base">
              Please proceed to{" "}
              <span className="font-semibold text-white">
                {calledJob.barberName &&
                calledJob.barberName !== "Any Barber" &&
                calledJob.barberName !== "Unassigned"
                  ? `${calledJob.barberName}'s chair`
                  : "the barber chair"}
              </span>
            </div>
          </div>
        )}

        <div className="grid flex-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Barber Chairs + Signature Services & Loyalty Showcase */}
          <section className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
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
                    {!voiceMuted && (
                      <button
                        type="button"
                        onClick={handleTestVoice}
                        className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-stone-600 transition hover:border-[#113C2D]/40 hover:text-[#113C2D]"
                        title="Lower music, play ding-dong bell, and test natural voice announcement"
                      >
                        Test Voice
                      </button>
                    )}
                    {!voiceMuted && !isFullscreen && availableVoices.length > 1 && (
                      <select
                        value={
                          selectedVoiceURI ||
                          availableVoices[0]?.voiceURI ||
                          ""
                        }
                        onChange={(e) => {
                          const uri = e.target.value;
                          setSelectedVoiceURI(uri);
                          selectedVoiceURIRef.current = uri;
                          try {
                            window.localStorage.setItem(
                              TV_VOICE_STORAGE_KEY,
                              uri
                            );
                          } catch {
                            // Ignore storage errors
                          }
                        }}
                        aria-label="Calling voice"
                        className="max-w-[170px] rounded-md border border-stone-200 bg-white px-2 py-1 text-[10px] font-medium text-stone-600 transition hover:border-[#113C2D]/40 focus:border-[#113C2D] focus:outline-none"
                      >
                        {availableVoices.map((v) => (
                          <option key={v.voiceURI} value={v.voiceURI}>
                            {v.name
                              .replace(/Microsoft |Google |Online \(Natural\) - /g, "")
                              .trim()}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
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

            <div className="grid gap-4 sm:grid-cols-2 xl:gap-5">
              {onDuty.map((barber, idx) => {
                const isJustCalled =
                  calledJob != null && barber.currentJob?.id === calledJob.id;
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
                    key={barber.id}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    className={`tv-fade-up flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-xs transition-all duration-300 xl:p-7 ${
                      isJustCalled
                        ? "tv-ring-glow border-emerald-500"
                        : barber.isBusy
                          ? "border-stone-200"
                          : "border-stone-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-100 text-sm font-bold text-stone-700 xl:h-16 xl:w-16 xl:text-base">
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
                          <div className="text-lg font-bold tracking-tight text-stone-900 xl:text-xl">
                            {barber.name}
                          </div>
                          <div className="text-xs text-stone-500 xl:text-sm">
                            {barber.specialty}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
                          !isShopOpen
                            ? "border-stone-200 bg-stone-100 text-stone-500"
                            : barber.isBusy
                              ? "border-rose-200 bg-rose-50 text-rose-700"
                              : barber.dutyStatus === "break"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            !isShopOpen
                              ? "bg-stone-400"
                              : barber.isBusy
                                ? "animate-pulse bg-rose-500"
                                : barber.dutyStatus === "break"
                                  ? "bg-amber-500"
                                  : "animate-pulse bg-emerald-500"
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
                      <div className="mt-5 flex h-24 items-center justify-center rounded-xl border border-dashed border-stone-200 bg-stone-50/90 text-sm font-medium text-stone-500 xl:h-28">
                        Shop Closed ({settings.openHours})
                      </div>
                    ) : barber.isBusy && barber.currentJob ? (
                      <div className="mt-5 space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4 xl:p-5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono text-3xl font-bold tabular-nums text-[#113C2D] xl:text-4xl">
                            #{barber.currentJob.ticketCode}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium tabular-nums text-stone-600 xl:text-sm">
                            <Clock className="h-4 w-4 text-stone-400" />~
                            {barber.remainingMin}m left
                          </span>
                        </div>
                        <div>
                          <div className="text-base font-semibold text-stone-900 xl:text-lg">
                            {barber.currentJob.customerName}
                          </div>
                          <div className="text-xs text-stone-500 xl:text-sm">
                            {barber.currentJob.serviceNames}
                          </div>
                        </div>
                        {/* Subtle animated haircut progress bar */}
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                          <div
                            style={{ width: `${progressPct}%` }}
                            className="tv-sheen-layer h-full rounded-full bg-[#113C2D] transition-all duration-1000 ease-out"
                          />
                        </div>
                      </div>
                    ) : barber.isBusy ? (
                      <div className="mt-5 flex h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-rose-200 bg-rose-50/40 text-sm font-semibold text-rose-800 xl:h-28 xl:text-base">
                        <Scissors className="h-4 w-4" />
                        Currently Busy — Serving Customer
                      </div>
                    ) : barber.dutyStatus === "break" ? (
                      <div className="mt-5 flex h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-amber-200 bg-amber-50/50 text-sm font-semibold text-amber-800 xl:h-28 xl:text-base">
                        <Clock className="h-4 w-4" />
                        Taking a Short Break — Back Soon
                      </div>
                    ) : (
                      <div className="mt-5 flex h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 text-sm font-semibold text-emerald-800 xl:h-28 xl:text-base">
                        <Scissors className="h-4 w-4" />
                        Chair Open — Walk-In Welcome
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Luxury Rotating Signature Services & Loyalty Showcase */}
            {visibleServices.length > 0 && (
              <div className="tv-sheen-layer mt-auto overflow-hidden rounded-2xl bg-[#113C2D] text-white shadow-sm">
                <div className="px-6 py-5 xl:px-7 xl:py-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
                    <div>
                      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
                        Signature Services Menu
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-white/95 xl:text-base">
                        Crafted precision grooming at {settings.shopName}
                      </div>
                    </div>
                    {settings.loyaltyEnabled && (
                      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/15 px-3.5 py-1.5 text-xs font-medium text-emerald-100">
                        <Award className="h-4 w-4 text-emerald-300" />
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
                    className="tv-fade-up mt-4 grid gap-3 sm:grid-cols-3"
                  >
                    {visibleServices.map((svc) => (
                      <div
                        key={svc.id}
                        className="rounded-xl border border-white/10 bg-white/5 px-4 py-3.5 backdrop-blur-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-semibold text-white xl:text-base">
                            {svc.name}
                          </div>
                          <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-emerald-300 xl:text-base">
                            {settings.currency} {svc.price}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-white/65">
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

          {/* RIGHT: Up Next Queue + Walk-In QR + Shop Ambience */}
          <aside className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-xs xl:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
                <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-stone-900 xl:text-base">
                  Up Next ({queue.length})
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                  Live Sync
                </span>
              </div>

              {queue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 p-7 text-center text-xs text-stone-500 xl:text-sm">
                  No waiting queue — scan QR below to check in.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {queue.slice(0, 6).map((ticket, idx) => (
                    <div
                      key={ticket.id}
                      style={{ animationDelay: `${idx * 55}ms` }}
                      className={`tv-fade-up flex items-center justify-between rounded-xl border px-4 py-3.5 transition ${
                        idx === 0
                          ? "border-[#113C2D]/30 bg-[#113C2D]/[0.04]"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`flex h-10 w-12 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-bold tabular-nums ${
                            idx === 0
                              ? "bg-[#113C2D] text-white"
                              : "border border-stone-200 bg-stone-50 text-[#113C2D]"
                          }`}
                        >
                          #{ticket.ticketCode}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-stone-900 xl:text-base">
                              {ticket.customerName}
                            </span>
                            {idx === 0 && (
                              <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-800">
                                Next Up
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-stone-500">
                            {ticket.serviceNames} • {ticket.totalDurationMin}m
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-semibold text-stone-700 xl:text-sm">
                          {ticket.barberName}
                        </div>
                        <div className="font-mono text-[10px] text-stone-400">
                          Queue #{idx + 1}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs xl:p-6">
              <div className="relative shrink-0 rounded-xl border border-stone-200 bg-white p-2.5">
                <span className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 border-l-2 border-t-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 border-r-2 border-t-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute bottom-1 left-1 h-2.5 w-2.5 border-b-2 border-l-2 border-[#113C2D]" />
                <span className="pointer-events-none absolute bottom-1 right-1 h-2.5 w-2.5 border-b-2 border-r-2 border-[#113C2D]" />
                <QRCodeSVG value={qrUrl} size={116} level="M" />
              </div>
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#113C2D]">
                  Walk-In Check-In
                </div>
                <div className="text-base font-bold text-stone-900 xl:text-lg">
                  Scan QR to Join Queue
                </div>
                <p className="text-xs leading-relaxed text-stone-500 xl:text-sm">
                  Pick your service, view live barber status, and track your
                  turn directly on your phone.
                </p>
              </div>
            </div>

            {/* Shop Ambience YouTube Player */}
            <div className="mt-auto overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-stone-200 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-stone-800 xl:text-sm">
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
