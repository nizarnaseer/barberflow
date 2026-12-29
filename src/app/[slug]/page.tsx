"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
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
  Sparkles,
  Camera,
  Copy,
  XCircle,
  Award,
  Bell,
  Globe,
  MessageCircle,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { TopNav } from "@/components/TopNav";
import { QrModal } from "@/components/QrModal";
import { generateTimeSlots, isWithinWorkingHours } from "@/lib/hours";
import { getShopBlockReason, hasProFeatures } from "@/lib/plans";
import { useLanguage, type Locale } from "@/lib/i18n";
import type { Booking, LoyaltyStatus } from "@/lib/types";

type TranslateFn = (en: string, bm: string, ta?: string) => string;

function translateCategory(cat: string, t: TranslateFn): string {
  const key = cat.trim().toLowerCase();
  if (key === "all") return t("All", "Semua", "அனைத்தும்");
  if (key === "haircut") return t("Haircut", "Gunting Rambut", "முடி வெட்டு");
  if (key === "combo") return t("Combo", "Kombo", "கூட்டு");
  if (key === "beard") return t("Beard", "Janggut", "தாடி");
  if (key === "add-on" || key === "addon") return t("Add-On", "Tambahan", "கூடுதல்");
  return cat;
}

function translateSpecialty(specialty: string, t: TranslateFn): string {
  const key = specialty.trim().toLowerCase();
  if (key === "master barber")
    return t("Master Barber", "Tukang Gunting Utama", "தலைமை சிகை அலங்காரர்");
  if (key === "senior barber")
    return t("Senior Barber", "Tukang Gunting Kanan", "மூத்த சிகை அலங்காரர்");
  if (key === "fade specialist")
    return t("Fade Specialist", "Pakar Fade", "ஃபேட் நிபுணர்");
  if (key === "junior barber")
    return t("Junior Barber", "Tukang Gunting Muda", "இளைய சிகை அலங்காரர்");
  return specialty;
}

function translateDefaultService(
  name: string,
  description: string,
  t: TranslateFn
): { name: string; description: string } {
  const key = name.trim().toLowerCase();
  if (key === "classic haircut") {
    return {
      name: t("Classic Haircut", "Gunting Rambut Klasik", "கிளாசிக் முடி வெட்டு"),
      description: t(
        description,
        "Guntingan gunting & mesin kemas termasuk cukuran leher dan penggayaan.",
        "கழுத்து ஷேவ் மற்றும் ஸ்டைலிங்குடன் துல்லியமான கத்தரிக்கோல் & கிளிப்பர் வெட்டு."
      ),
    };
  }
  if (key === "skin fade / taper") {
    return {
      name: t("Skin Fade / Taper", "Skin Fade / Taper", "ஸ்கின் ஃபேட் / டேப்பர்"),
      description: t(
        description,
        "Fade kosong yang licin dengan kemasan garisan tepi yang tajam.",
        "கூர்மையான லைன்-அப் உடன் சீரான ஜீரோ-கேப் ஃபேட்."
      ),
    };
  }
  if (key === "haircut + beard trim") {
    return {
      name: t("Haircut + Beard Trim", "Gunting Rambut + Kemas Janggut", "முடி வெட்டு + தாடி திருத்தம்"),
      description: t(
        description,
        "Guntingan rambut penuh bersama pembentukan janggut dan kemasan pisau cukur.",
        "தாடி வடிவமைப்பு மற்றும் ரேசர் ஃபினிஷுடன் முழு முடி வெட்டு."
      ),
    };
  }
  if (key === "beard trim & hot towel") {
    return {
      name: t("Beard Trim & Hot Towel", "Kemas Janggut & Tuala Panas", "தாடி திருத்தம் & சூடான துண்டு"),
      description: t(
        description,
        "Pembentukan janggut terperinci dengan rawatan tuala panas.",
        "சூடான துண்டு சிகிச்சையுடன் துல்லியமான தாடி வடிவமைப்பு."
      ),
    };
  }
  if (key === "kids cut (under 12)") {
    return {
      name: t("Kids Cut (Under 12)", "Gunting Kanak-Kanak (Bawah 12)", "சிறுவர் முடி வெட்டு (12 வயதுக்கு கீழ்)"),
      description: t(
        description,
        "Guntingan lembut dan kemas untuk si cilik.",
        "சிறுவர்களுக்கான மென்மையான மற்றும் சுத்தமான முடி வெட்டு."
      ),
    };
  }
  if (key === "hair wash & styling") {
    return {
      name: t("Hair Wash & Styling", "Cuci Rambut & Penggayaan", "தலை குளியல் & ஸ்டைலிங்"),
      description: t(
        description,
        "Cuci rambut bersama urutan kepala, pengeringan dan kemasan pomade.",
        "உச்சந்தலை மசாஜ், உலர்த்துதல் மற்றும் பொமேட் ஸ்டைலிங்."
      ),
    };
  }
  return { name, description };
}

export default function TenantCustomerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { lang, setLang, t } = useLanguage();
  const { state, loading, notFound, connected, refresh } =
    useLiveShopState(slug);
  const [qrOpen, setQrOpen] = useState(false);
  const [langPopupOpen, setLangPopupOpen] = useState(false);
  const [qrCustomerMode, setQrCustomerMode] = useState(false);

  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [selectedUpsellIds, setSelectedUpsellIds] = useState<number[]>([]);
  const [selectedBarberId, setSelectedBarberId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [bookingType, setBookingType] = useState<"walk_in" | "pre_book">(
    "walk_in"
  );
  const [preBookDate, setPreBookDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86_400_000);
    return tomorrow.toISOString().split("T")[0];
  });
  const [preBookTime, setPreBookTime] = useState("17:00");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [myTicketId, setMyTicketId] = useState<number | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<Booking | null>(null);
  const [ticketHighlight, setTicketHighlight] = useState(false);
  const activeTicketRef = useRef<HTMLElement | null>(null);
  const shouldScrollToTicketRef = useRef(false);
  const bookNowRef = useRef<HTMLElement | null>(null);
  const hasAutoScrolledToBookRef = useRef(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [copiedTicket, setCopiedTicket] = useState(false);
  const [cancellingTicket, setCancellingTicket] = useState(false);
  const [ticketAlertMuted, setTicketAlertMuted] = useState(false);
  const lastAlertStateRef = useRef<"none" | "up_next" | "in_chair">("none");

  const [aiOpen, setAiOpen] = useState(false);
  const [faceShape, setFaceShape] = useState("Oval");
  const [hairType, setHairType] = useState("Straight");
  const [selfieDataUrl, setSelfieDataUrl] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<
    {
      title: string;
      beard: string;
      reason: string;
      barberNote: string;
      imageUrl?: string;
    }[]
  >([]);
  const [previewAiStyle, setPreviewAiStyle] = useState<{
    title: string;
    beard: string;
    reason: string;
    barberNote: string;
    imageUrl?: string;
  } | null>(null);
  const [styleNote, setStyleNote] = useState("");

  const [loyaltyLookup, setLoyaltyLookup] = useState<{
    phone: string;
    data: LoyaltyStatus;
  } | null>(null);
  const [returningLookup, setReturningLookup] = useState<{
    phone: string;
    profile: {
      found: boolean;
      customerName: string;
      visitsCount: number;
      lastServiceIds: number[];
      lastServiceNames: string;
      lastBarberId: number | null;
      lastBarberName: string;
    };
  } | null>(null);
  const [loyaltyLoading, setLoyaltyLoading] = useState(false);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);

  useEffect(() => {
    const digits = customerPhone.replace(/[^0-9]/g, "");
    if (!state || digits.length < 9) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoyaltyLoading(true);
      try {
        const res = await fetch(
          `/api/s/${slug}/loyalty?phone=${encodeURIComponent(digits)}`,
          { cache: "no-store", signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as LoyaltyStatus & {
          returningProfile?: {
            found: boolean;
            customerName: string;
            visitsCount: number;
            lastServiceIds: number[];
            lastServiceNames: string;
            lastBarberId: number | null;
            lastBarberName: string;
          };
        };
        if (controller.signal.aborted) return;
        setLoyaltyLookup({ phone: digits, data });
        setRedeemLoyalty(Boolean(data.enabled && data.rewardReady));
        if (data.returningProfile) {
          setReturningLookup({ phone: digits, profile: data.returningProfile });
          if (data.returningProfile.found && data.returningProfile.customerName) {
            setCustomerName((prev) =>
              prev.trim() ? prev : data.returningProfile!.customerName
            );
          }
        }
      } catch {
        // Ignore abort or transient network error
      } finally {
        if (!controller.signal.aborted) {
          setLoyaltyLoading(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug, customerPhone, state]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const qrFromUrl =
          urlParams.get("qr") === "1" ||
          urlParams.get("checkin") === "1" ||
          window.location.hash === "#book-now";
        const qrFromSession =
          sessionStorage.getItem(`barbers_qr_mode_${slug}`) === "1";
        if (qrFromUrl || qrFromSession) {
          sessionStorage.setItem(`barbers_qr_mode_${slug}`, "1");
          setQrCustomerMode(true);
        }
        const paramTicket = urlParams.get("ticket");
        const savedTicket =
          paramTicket ?? localStorage.getItem(`barbers_ticket_${slug}`);
        if (savedTicket) {
          const parsed = Number(savedTicket);
          if (Number.isFinite(parsed) && parsed > 0) {
            setMyTicketId(parsed);
          }
        }
        const savedGuest = localStorage.getItem("barbers_guest");
        if (savedGuest) {
          const guest = JSON.parse(savedGuest) as {
            name?: string;
            phone?: string;
          };
          if (guest.name) setCustomerName((prev) => prev || guest.name || "");
          if (guest.phone)
            setCustomerPhone((prev) => prev || guest.phone || "");
        }
      } catch {
        // Ignore storage errors
      }
    });
  }, [slug]);

  const activeServices = useMemo(
    () => (state?.services ?? []).filter((s) => s.isActive),
    [state]
  );

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(new Set(activeServices.map((s) => s.category || "Haircut"))),
    ],
    [activeServices]
  );

  const filteredServices = useMemo(
    () =>
      selectedCategory === "All"
        ? activeServices
        : activeServices.filter(
            (s) => (s.category || "Haircut") === selectedCategory
          ),
    [activeServices, selectedCategory]
  );

  const onDutyBarbers = useMemo(
    () =>
      (state?.barbers ?? []).filter(
        (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
      ),
    [state]
  );

  const availableCount = onDutyBarbers.filter(
    (b) => !b.isBusy && b.dutyStatus !== "break"
  ).length;

  const selectedServices = useMemo(
    () => activeServices.filter((s) => selectedServiceIds.includes(s.id)),
    [activeServices, selectedServiceIds]
  );

  const suggestedUpsells = useMemo(() => {
    if (!state) return [];
    const proOk = hasProFeatures(state.settings.plan, state.settings.trialEndsAt);
    if (!proOk || !state.settings.upsellEnabled || selectedServices.length === 0) {
      return [];
    }
    const selectedCats = new Set(
      selectedServices.map((s) => (s.category || "Haircut").toLowerCase())
    );
    const selectedNamesLower = selectedServices.map((s) => s.name.toLowerCase());
    const candidates = (state.upsells ?? []).filter((u) => {
      if (!u.isActive) return false;
      const uLower = u.name.toLowerCase().trim();
      if (!uLower) return false;
      if (selectedNamesLower.some((sn) => sn.includes(uLower))) return false;
      return true;
    });
    const scored = candidates.map((u) => {
      const catLower = (u.triggerCategory || "All").toLowerCase();
      const score = selectedCats.has(catLower)
        ? 2
        : catLower === "all"
          ? 1
          : 0;
      return { u, score };
    });
    return scored
      .filter((x) => x.score > 0 || candidates.length <= 3)
      .sort((a, b) => b.score - a.score || a.u.sortOrder - b.u.sortOrder)
      .slice(0, 3)
      .map((x) => x.u);
  }, [state, selectedServices]);

  const selectedUpsells = useMemo(() => {
    if (!state || !state.settings.upsellEnabled || selectedServices.length === 0) {
      return [];
    }
    const proOk = hasProFeatures(state.settings.plan, state.settings.trialEndsAt);
    if (!proOk) return [];
    return (state.upsells ?? []).filter(
      (u) => u.isActive && selectedUpsellIds.includes(u.id)
    );
  }, [state, selectedUpsellIds, selectedServices.length]);

  const totalDurationMin =
    selectedServices.reduce((sum, s) => sum + s.durationMin, 0) +
    selectedUpsells.reduce((sum, u) => sum + u.durationMin, 0);
  const totalPrice =
    selectedServices.reduce((sum, s) => sum + s.price, 0) +
    selectedUpsells.reduce((sum, u) => sum + u.price, 0);

  const liveTicket: Booking | null = useMemo(() => {
    if (!myTicketId) return null;
    if (state) {
      const found =
        state.activeJobs.find((b) => b.id === myTicketId) ??
        state.queue.find((b) => b.id === myTicketId) ??
        (state.preBookings ?? []).find((b) => b.id === myTicketId) ??
        state.recentCompleted.find((b) => b.id === myTicketId) ??
        null;
      if (found) return found;
    }
    if (submittedTicket && submittedTicket.id === myTicketId) {
      return submittedTicket;
    }
    return null;
  }, [myTicketId, state, submittedTicket]);

  const hasState = Boolean(state);

  const scrollToBookNow = () => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bookNowRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
    window.setTimeout(() => {
      bookNowRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 120);
  };

  const clearQrUrlParams = () => {
    try {
      window.history.replaceState(null, "", `/${slug}`);
    } catch {
      // Ignore history errors
    }
  };

  const handleSelectQrLanguage = (choice: Locale) => {
    setLang(choice);
    setLangPopupOpen(false);
    clearQrUrlParams();
    scrollToBookNow();
  };

  const handleCloseLangPopup = () => {
    setLangPopupOpen(false);
    clearQrUrlParams();
    scrollToBookNow();
  };

  useEffect(() => {
    if (loading || !hasState || hasAutoScrolledToBookRef.current) return;
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("ticket")) return;
    const isQrEntry =
      params.get("qr") === "1" ||
      params.get("checkin") === "1" ||
      window.location.hash === "#book-now";
    const wantsScrollOnly = params.get("scroll") === "book";
    if (!isQrEntry && !wantsScrollOnly) return;

    hasAutoScrolledToBookRef.current = true;
    const openTimer = isQrEntry
      ? window.setTimeout(() => {
          setLangPopupOpen(true);
        }, 0)
      : null;
    if (wantsScrollOnly) {
      try {
        window.history.replaceState(null, "", `/${slug}`);
      } catch {
        // Ignore history errors
      }
    }
    let raf1 = 0;
    let raf2 = 0;
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        bookNowRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    });
    const scrollFallbackTimer = window.setTimeout(() => {
      bookNowRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 120);

    return () => {
      if (openTimer !== null) window.clearTimeout(openTimer);
      window.clearTimeout(scrollFallbackTimer);
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [loading, hasState, slug]);

  const liveTicketId = liveTicket?.id ?? null;
  const liveTicketStatus = liveTicket?.status ?? null;

  useEffect(() => {
    if (!liveTicketId || liveTicketStatus !== "completed") return;
    try {
      localStorage.removeItem(`barbers_ticket_${slug}`);
    } catch {
      // Ignore storage errors
    }
  }, [liveTicketId, liveTicketStatus, slug]);

  useEffect(() => {
    if (!liveTicketId || !shouldScrollToTicketRef.current) return;
    shouldScrollToTicketRef.current = false;

    let raf1 = 0;
    let raf2 = 0;
    const highlightStartTimer = setTimeout(() => setTicketHighlight(true), 0);
    const highlightClearTimer = setTimeout(
      () => setTicketHighlight(false),
      3_000
    );

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        if (activeTicketRef.current) {
          activeTicketRef.current.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      clearTimeout(highlightStartTimer);
      clearTimeout(highlightClearTimer);
    };
  }, [liveTicketId]);

  const queuePosition = useMemo(() => {
    if (!liveTicket || !state || liveTicket.status !== "waiting") return null;
    const idx = state.queue.findIndex((b) => b.id === liveTicket.id);
    return idx >= 0 ? idx + 1 : null;
  }, [liveTicket, state]);

  useEffect(() => {
    if (!liveTicket) {
      lastAlertStateRef.current = "none";
      return;
    }
    const nextAlertState: "none" | "up_next" | "in_chair" =
      liveTicket.status === "in_progress"
        ? "in_chair"
        : liveTicket.status === "waiting" && queuePosition === 1
          ? "up_next"
          : "none";

    if (
      nextAlertState !== "none" &&
      nextAlertState !== lastAlertStateRef.current
    ) {
      lastAlertStateRef.current = nextAlertState;
      if (!ticketAlertMuted && typeof window !== "undefined") {
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          try {
            navigator.vibrate([220, 100, 220, 100, 350]);
          } catch {
            // Ignore vibration permission errors
          }
        }
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext?: typeof AudioContext })
              .webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            const now = ctx.currentTime;
            const tones = nextAlertState === "in_chair" ? [880, 1174.66, 1318.51] : [783.99, 1046.5];
            tones.forEach((freq, idx) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(freq, now + idx * 0.14);
              gain.gain.setValueAtTime(0.001, now + idx * 0.14);
              gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.14 + 0.02);
              gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.35);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now + idx * 0.14);
              osc.stop(now + idx * 0.14 + 0.36);
            });
          }
        } catch {
          // Ignore browser autoplay restrictions
        }
      }
    } else if (nextAlertState === "none") {
      lastAlertStateRef.current = "none";
    }
  }, [liveTicket, queuePosition, ticketAlertMuted]);

  const ticketEstWaitMin = useMemo(() => {
    if (!liveTicket || !state || liveTicket.status !== "waiting") return null;
    if (liveTicket.bookingType === "pre_book") return null;
    if (typeof liveTicket.estimatedWaitMin === "number") {
      return liveTicket.estimatedWaitMin;
    }
    if (liveTicket.barberId) {
      const assignedBarber = state.barbers.find(
        (b) => b.id === liveTicket.barberId
      );
      const aheadSameBarber = state.queue.filter(
        (b) =>
          b.barberId === liveTicket.barberId &&
          b.createdAt < liveTicket.createdAt
      );
      const aheadDur = aheadSameBarber.reduce(
        (sum, b) => sum + b.totalDurationMin,
        0
      );
      return (assignedBarber?.remainingMin ?? 0) + aheadDur;
    }
    const idx = state.queue.findIndex((b) => b.id === liveTicket.id);
    if (idx < 0) return 0;
    const freeBarbers = state.barbers.filter(
      (b) => b.isOnDuty && b.dutyStatus === "available" && !b.isBusy
    ).length;
    const sharedAhead = state.queue
      .slice(0, idx)
      .filter((b) => b.barberId === null);
    if (sharedAhead.length < freeBarbers) return 0;
    const workingBarbers = state.barbers.filter(
      (b) => b.isOnDuty && b.dutyStatus !== "break"
    );
    const busyRemaining = workingBarbers
      .filter((b) => b.isBusy)
      .map((b) => b.remainingMin);
    const minBusyRemaining =
      freeBarbers > 0
        ? 0
        : busyRemaining.length > 0
          ? Math.min(...busyRemaining)
          : 0;
    const aheadDur = sharedAhead.reduce((sum, b) => sum + b.totalDurationMin, 0);
    return (
      minBusyRemaining + Math.round(aheadDur / Math.max(1, workingBarbers.length))
    );
  }, [liveTicket, state]);

  const handleDismissTicket = () => {
    setMyTicketId(null);
    setSubmittedTicket(null);
    setTicketHighlight(false);
    try {
      localStorage.removeItem(`barbers_ticket_${slug}`);
      window.history.replaceState(null, "", `/${slug}`);
    } catch {
      // Ignore storage/history errors
    }
  };

  const handleCopyTicketLink = async () => {
    if (!liveTicket) return;
    try {
      const url = `${window.location.origin}/${slug}?ticket=${liveTicket.id}`;
      await navigator.clipboard.writeText(url);
      setCopiedTicket(true);
      setTimeout(() => setCopiedTicket(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleCancelMyTicket = async () => {
    if (!liveTicket) return;
    if (
      !window.confirm(
        t(
          "Cancel your queue turn?",
          "Batalkan giliran anda?",
          "உங்கள் வரிசை முறையை ரத்து செய்யவா?"
        )
      )
    )
      return;
    setCancellingTicket(true);
    try {
      const res = await fetch(`/api/s/${slug}/bookings/${liveTicket.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      if (res.ok) {
        handleDismissTicket();
        await refresh();
      }
    } finally {
      setCancellingTicket(false);
    }
  };

  const toggleService = (id: number) => {
    setSelectedServiceIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      if (next.length === 0) setSelectedUpsellIds([]);
      return next;
    });
  };

  const toggleUpsell = (id: number) => {
    setSelectedUpsellIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedServiceIds.length === 0) {
      setError(
        t(
          "Please select at least one service.",
          "Sila pilih sekurang-kurangnya satu servis.",
          "தயவுசெய்து குறைந்தபட்சம் ஒரு சேவையைத் தேர்ந்தெடுக்கவும்."
        )
      );
      return;
    }
    if (!customerName.trim()) {
      setError(
        t(
          "Please enter your name.",
          "Sila masukkan nama anda.",
          "தயவுசெய்து உங்கள் பெயரை உள்ளிடவும்."
        )
      );
      return;
    }
    if (!customerPhone.trim()) {
      setError(
        t(
          "Please enter your WhatsApp / phone number for queue updates.",
          "Sila masukkan nombor WhatsApp / telefon anda untuk kemas kini giliran.",
          "வரிசை தகவல்களுக்கு உங்கள் WhatsApp / தொலைபேசி எண்ணை உள்ளிடவும்."
        )
      );
      return;
    }

    let scheduledAt: number | null = null;
    if (bookingType === "pre_book") {
      const slots = state
        ? generateTimeSlots(state.settings.openTime, state.settings.closeTime, 30)
        : ["17:00"];
      const effectiveTime = slots.includes(preBookTime)
        ? preBookTime
        : slots[0] ?? "10:00";
      scheduledAt = new Date(`${preBookDate}T${effectiveTime}:00`).getTime();
      if (!Number.isFinite(scheduledAt) || scheduledAt < Date.now()) {
        setError(
          t(
            "Please choose a future date and time slot.",
            "Sila pilih tarikh dan slot masa akan datang.",
            "தயவுசெய்து எதிர்கால தேதி மற்றும் நேரத்தைத் தேர்ந்தெடுக்கவும்."
          )
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const digitsForSubmit = customerPhone.replace(/[^0-9]/g, "");
      const canRedeemSubmit = Boolean(
        state &&
          hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
          state.settings.loyaltyEnabled &&
          loyaltyLookup?.phone === digitsForSubmit &&
          loyaltyLookup.data.enabled &&
          loyaltyLookup.data.rewardReady &&
          redeemLoyalty
      );
      const res = await fetch(`/api/s/${slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          marketingOptIn,
          barberId: selectedBarberId,
          serviceIds: selectedServiceIds,
          upsellIds: selectedUpsells.map((u) => u.id),
          bookingType,
          scheduledAt,
          styleNote,
          redeemLoyalty: canRedeemSubmit,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          data.error ??
            t(
              "Could not join queue.",
              "Tidak dapat menyertai giliran.",
              "வரிசையில் சேர முடியவில்லை."
            )
        );
        return;
      }
      shouldScrollToTicketRef.current = true;
      setSubmittedTicket(data.booking as Booking);
      setMyTicketId(data.booking.id);
      try {
        localStorage.setItem(`barbers_ticket_${slug}`, String(data.booking.id));
        localStorage.setItem(
          "barbers_guest",
          JSON.stringify({
            name: customerName.trim(),
            phone: customerPhone.trim(),
          })
        );
        window.history.replaceState(
          null,
          "",
          `/${slug}?ticket=${data.booking.id}`
        );
      } catch {
        // Ignore storage/history errors
      }
      setSelectedServiceIds([]);
      setSelectedUpsellIds([]);
      setStyleNote("");
      setAiSuggestions([]);
      setSelfieDataUrl("");
      setAiOpen(false);
      setRedeemLoyalty(false);
      setLoyaltyLookup(null);
      void refresh();
    } catch {
      setError(
        t(
          "Network error. Please try again.",
          "Ralat rangkaian. Sila cuba lagi.",
          "இணையப் பிழை. மீண்டும் முயற்சிக்கவும்."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F2] p-6 text-center text-stone-800">
        <h1 className="text-xl font-semibold text-stone-900">
          {t("Shop Not Found", "Kedai Tidak Dijumpai", "கடை கிடைக்கவில்லை")}
        </h1>
        <p className="mt-2 text-xs text-stone-500">
          {t(
            "No barbershop exists at",
            "Tiada kedai gunting ditemui di",
            "இங்கே சலூன் எதுவும் இல்லை"
          )}{" "}
          <span className="font-mono">/{slug}</span>.
        </p>
        <Link
          href="/"
          className="mt-5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white"
        >
          {t("Return to Barbers", "Kembali ke Barbers", "Barbers-க்கு திரும்பவும்")}
        </Link>
      </div>
    );
  }

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-800">
        <TopNav slug={slug} customerMode={qrCustomerMode} />
        <div className="mx-auto max-w-6xl px-4 py-16 text-center text-xs text-stone-500">
          {t(
            "Loading floor status...",
            "Memuatkan status kerusi...",
            "இருக்கை நிலை ஏற்றப்படுகிறது..."
          )}
        </div>
      </div>
    );
  }

  const { settings, queue } = state;
  const isShopOpen = isWithinWorkingHours(settings.openTime, settings.closeTime);
  const isProPlan = hasProFeatures(settings.plan, settings.trialEndsAt);
  const phoneDigits = customerPhone.replace(/[^0-9]/g, "");
  const loyaltyStatus =
    isProPlan &&
    settings.loyaltyEnabled &&
    phoneDigits.length >= 9 &&
    loyaltyLookup?.phone === phoneDigits
      ? loyaltyLookup.data
      : null;
  const appliedLoyaltyDiscount =
    isProPlan &&
    settings.loyaltyEnabled &&
    loyaltyStatus?.enabled &&
    loyaltyStatus.rewardReady &&
    redeemLoyalty
      ? Math.min(
          totalPrice,
          Math.max(
            0,
            loyaltyStatus.discountAmount || settings.loyaltyDiscountAmount || 0
          )
        )
      : 0;
  const finalTotalPrice = Math.max(0, totalPrice - appliedLoyaltyDiscount);
  const blockReason = getShopBlockReason(settings);
  const preBookSlots = generateTimeSlots(settings.openTime, settings.closeTime, 30);
  const effectivePreBookTime = preBookSlots.includes(preBookTime)
    ? preBookTime
    : preBookSlots[0] ?? "10:00";
  const slotDurationMin = Math.max(
    15,
    totalDurationMin || settings.defaultDurationMin || 30
  );
  const isBarberBusyAtSlot = (
    barberId: number,
    slotMs: number,
    durMin: number
  ): boolean => {
    if (!Number.isFinite(slotMs)) return false;
    const newEnd = slotMs + durMin * 60_000;
    return (state.preBookings ?? []).some((b) => {
      if (b.barberId !== barberId || !b.scheduledAt) return false;
      const bStart = b.scheduledAt;
      const bEnd = bStart + Math.max(15, b.totalDurationMin || 30) * 60_000;
      return bStart < newEnd && slotMs < bEnd;
    });
  };
  const isSlotTaken = (timeStr: string): boolean => {
    const slotMs = new Date(`${preBookDate}T${timeStr}:00`).getTime();
    if (!Number.isFinite(slotMs)) return false;
    if (selectedBarberId !== null) {
      return isBarberBusyAtSlot(selectedBarberId, slotMs, slotDurationMin);
    }
    return (
      onDutyBarbers.length > 0 &&
      onDutyBarbers.every((b) =>
        isBarberBusyAtSlot(b.id, slotMs, slotDurationMin)
      )
    );
  };
  const selectedSlotMs = new Date(
    `${preBookDate}T${effectivePreBookTime}:00`
  ).getTime();
  const selectedSlotTaken =
    bookingType === "pre_book" && isSlotTaken(effectivePreBookTime);
  const walkInBlocked = bookingType === "walk_in" && !isShopOpen;

  return (
    <div className="min-h-screen bg-[#F7F6F2] pb-20 text-stone-900">
      <TopNav
        slug={slug}
        shopName={settings.shopName}
        logoUrl={settings.logoUrl}
        plan={settings.plan}
        trialEndsAt={settings.trialEndsAt}
        connected={connected}
        customerMode={qrCustomerMode}
        onOpenQr={() => setQrOpen(true)}
      />

      <main className="mx-auto max-w-6xl space-y-7 px-4 pt-5 sm:space-y-11 sm:px-6 sm:pt-8">
        {blockReason !== null && (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-xs text-amber-950 sm:flex-row sm:items-center">
            <div>
              <div className="font-semibold">
                {t(
                  "Online booking temporarily paused",
                  "Tempahan dalam talian dihentikan sementara",
                  "ஆன்லைன் முன்பதிவு தற்காலிகமாக நிறுத்தப்பட்டுள்ளது"
                )}
              </div>
              <p className="mt-0.5 text-amber-900/80">
                {t(
                  "This barbershop's subscription needs renewal before new online queue tickets can be submitted.",
                  "Langganan kedai gunting ini perlu diperbaharui sebelum tiket giliran dalam talian baharu boleh dihantar.",
                  "புதிய ஆன்லைன் வரிசை டிக்கெட்டுகளை சமர்ப்பிக்கும் முன் இந்த கடையின் சந்தாவைப் புதுப்பிக்க வேண்டும்."
                )}
              </p>
            </div>
            <Link
              href={`/${slug}/billing?upgrade=pro`}
              className="shrink-0 rounded-lg bg-[#113C2D] px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-[#0C2C21]"
            >
              {t(
                "Shop Owner: Renew Plan",
                "Pemilik: Perbaharui Pelan",
                "உரிமையாளர்: திட்டத்தை புதுப்பிக்கவும்"
              )}
            </Link>
          </div>
        )}
        {/* Header Summary */}
        <section className="flex flex-col justify-between gap-5 border-b border-stone-200 pb-6 lg:flex-row lg:items-end lg:pb-8">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#113C2D]">
                {t("Walk-In Check-In", "Daftar Masuk Walk-In", "நேரடி பதிவு")} •{" "}
                {settings.openHours}
              </span>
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
            <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
              {settings.shopName}
            </h1>
            <p className="text-sm leading-relaxed text-stone-600">
              {settings.tagline}
            </p>
            {(settings.address || settings.phone || settings.ssmNumber) && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-stone-500">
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
                className="inline-flex items-center gap-2 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                {t("Check In Now", "Daftar Masuk Sekarang", "இப்போது பதிவு செய்யவும்")}
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              {!qrCustomerMode && (
                <button
                  type="button"
                  onClick={() => setQrOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#113C2D]" />
                  {t("Counter QR", "QR Kaunter", "கவுண்டர் QR")}
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-stone-200 rounded-xl border border-stone-200 bg-white shadow-xs lg:w-80">
            <div className="p-3 text-center sm:p-4">
              <div
                className={`text-xl font-bold tabular-nums ${
                  isShopOpen ? "text-emerald-700" : "text-stone-400"
                }`}
              >
                {isShopOpen ? availableCount : 0}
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
              <div className="text-xl font-bold tabular-nums text-stone-900">
                {queue.length}
              </div>
              <div className="mt-0.5 text-[11px] leading-tight text-stone-500">
                {t("In Queue", "Dalam Giliran", "வரிசையில்")}
              </div>
            </div>
            <div className="p-3 text-center sm:p-4">
              <div className="text-xl font-bold tabular-nums text-stone-700">
                {settings.defaultDurationMin}m
              </div>
              <div className="mt-0.5 text-[11px] leading-tight text-stone-500">
                {t("Std Cut", "Masa Biasa", "சராசரி")}
              </div>
            </div>
          </div>
        </section>

        {/* Live Ticket Tracker */}
        {liveTicket && (() => {
          const isCompletedTicket = liveTicket.status === "completed";
          const isInChairTicket = liveTicket.status === "in_progress";
          const ticketHeaderLabel = isCompletedTicket
            ? t(
                "Visit Completed — Thank You",
                "Lawatan Selesai — Terima Kasih",
                "முடிந்துவிட்டது — நன்றி"
              )
            : isInChairTicket
              ? t("Now In Chair", "Sedang Digunting", "இப்போது இருக்கையில்")
              : liveTicket.bookingType === "pre_book"
                ? t("Confirmed Pre-Booking", "Tempahan Disahkan", "உறுதிப்படுத்தப்பட்ட முன்பதிவு")
                : t("Active Queue Ticket", "Tiket Giliran Aktif", "செயலில் உள்ள வரிசை டிக்கெட்");
          return (
          <section
            id="active-queue-ticket"
            ref={activeTicketRef}
            className={`scroll-mt-24 rounded-xl border bg-white p-4 shadow-xs transition-all duration-500 sm:p-5 ${
              isCompletedTicket
                ? "border-stone-200"
                : ticketHighlight
                  ? "border-emerald-400 ring-2 ring-emerald-400/50"
                  : "border-emerald-200"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider ${
                    isCompletedTicket ? "text-stone-600" : "text-emerald-700"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{ticketHeaderLabel}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="font-mono text-2xl font-bold tabular-nums text-stone-900">
                    #{liveTicket.ticketCode}
                  </span>
                  <span className="text-sm font-medium text-stone-700">
                    {liveTicket.customerName} — {liveTicket.serviceNames}
                  </span>
                </div>
                <p className="text-xs text-stone-500">
                  {t("Barber:", "Barber:", "சிகை அலங்காரர்:")}{" "}
                  <span className="font-medium text-stone-800">
                    {liveTicket.barberName}
                  </span>{" "}
                  • {t("Est.", "Angg.", "சுமார்")} {liveTicket.totalDurationMin}{" "}
                  min • {settings.currency} {liveTicket.totalPrice}
                </p>
                {!isCompletedTicket &&
                  (isInChairTicket || queuePosition === 1) && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
                      <Bell className="h-3.5 w-3.5 animate-bounce" />
                      {isInChairTicket
                        ? t(
                            "Your turn now — please proceed to your barber chair!",
                            "Giliran anda sekarang — sila ke kerusi barber!",
                            "இப்போது உங்கள் முறை — நாற்காலிக்குச் செல்லுங்கள்!"
                          )
                        : t(
                            "You're Up Next! Get ready near the shop.",
                            "Anda seterusnya! Sila bersedia berhampiran kedai.",
                            "அடுத்து நீங்கள்! கடைக்கு அருகில் தயாராக இருங்கள்."
                          )}
                    </div>
                  )}
                {!isCompletedTicket && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setTicketAlertMuted((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 hover:text-stone-800"
                    >
                      {ticketAlertMuted ? (
                        <VolumeX className="h-3 w-3" />
                      ) : (
                        <Volume2 className="h-3 w-3 text-[#113C2D]" />
                      )}
                      {ticketAlertMuted
                        ? t("Turn alert muted", "Bunyi amaran dimatikan", "ஒலி எச்சரிக்கை முடக்கப்பட்டது")
                        : t("Turn chime & vibrate ON", "Bunyi & getaran giliran AKTIF", "முறை ஒலி & அதிர்வு இயக்கம்")}
                    </button>
                  </div>
                )}
              </div>

              <div className="shrink-0">
                {liveTicket.status === "waiting" && (
                  <div className="rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2 text-center">
                    <div className="text-[10px] uppercase tracking-wider text-stone-500">
                      {t("Position", "Kedudukan", "நிலை")}
                    </div>
                    <div className="font-mono text-xl font-bold tabular-nums text-stone-900">
                      #{queuePosition ?? "-"}
                    </div>
                    {ticketEstWaitMin !== null && (
                      <div className="text-[10px] font-medium tabular-nums text-emerald-700">
                        {ticketEstWaitMin <= 0
                          ? t("Up next", "Seterusnya", "அடுத்தது")
                          : t(
                              `~${ticketEstWaitMin}m wait`,
                              `~${ticketEstWaitMin}m tunggu`,
                              `~${ticketEstWaitMin} நிமிடம்`
                            )}
                      </div>
                    )}
                  </div>
                )}
                {isInChairTicket && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-center">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                      {t("In Chair", "Di Kerusi", "இருக்கையில்")}
                    </div>
                    <div className="text-xs font-medium text-stone-900">
                      {t("Cut in progress", "Sedang digunting", "சேவை நடக்கிறது")}
                    </div>
                  </div>
                )}
                {isCompletedTicket && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-center">
                    <div className="text-xs font-semibold text-emerald-800">
                      {liveTicket.paymentStatus === "paid"
                        ? t(
                            "Completed • Paid",
                            "Selesai • Dibayar",
                            "முடிந்தது • செலுத்தப்பட்டது"
                          )
                        : t("Completed", "Selesai", "முடிந்தது")}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {!isCompletedTicket && (() => {
              const stepIdx = isInChairTicket
                ? 2
                : queuePosition === 1
                  ? 1
                  : 0;
              const steps = [
                t("In Queue", "Dalam Giliran", "வரிசையில்"),
                t("Up Next", "Seterusnya", "அடுத்தது"),
                t("In Chair", "Di Kerusi", "இருக்கையில்"),
              ];
              return (
                <div className="mt-3.5 border-t border-stone-100 pt-3.5">
                  <div className="grid grid-cols-3 gap-2">
                    {steps.map((label, idx) => {
                      const active = idx <= stepIdx;
                      const current = idx === stepIdx;
                      return (
                        <div key={label} className="space-y-1">
                          <div
                            className={`h-1.5 w-full rounded-full transition-all ${
                              active ? "bg-[#113C2D]" : "bg-stone-200"
                            } ${current ? "animate-pulse" : ""}`}
                          />
                          <div
                            className={`text-center text-[10px] font-semibold ${
                              active ? "text-[#113C2D]" : "text-stone-400"
                            }`}
                          >
                            {label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3.5">
              {!isCompletedTicket && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyTicketLink}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-stone-700 transition hover:bg-stone-50 sm:flex-none"
                  >
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    {copiedTicket
                      ? t("Copied", "Disalin", "நகலெடுக்கப்பட்டது")
                      : t("Copy Link", "Salin Pautan", "இணைப்பை நகலெடு")}
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `${settings.shopName} — Ticket #${liveTicket.ticketCode} (${liveTicket.serviceNames})\nTrack live queue: ${typeof window !== "undefined" ? `${window.location.origin}/${slug}?ticket=${liveTicket.id}` : `https://www.barbers.com.my/${slug}?ticket=${liveTicket.id}`}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium whitespace-nowrap text-emerald-800 transition hover:bg-emerald-100 sm:flex-none"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    {t(
                      "Save to WhatsApp",
                      "Simpan ke WhatsApp",
                      "WhatsApp-இல் சேமி"
                    )}
                  </a>
                </>
              )}
              {liveTicket.status === "waiting" && (
                <button
                  type="button"
                  disabled={cancellingTicket}
                  onClick={handleCancelMyTicket}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium whitespace-nowrap text-rose-700 transition hover:bg-rose-100 disabled:opacity-50 sm:flex-none"
                >
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  {cancellingTicket
                    ? t("Cancelling...", "Membatalkan...", "ரத்து செய்கிறது...")
                    : t("Cancel Turn", "Batal Giliran", "முறையை ரத்து செய்")}
                </button>
              )}
              <button
                type="button"
                onClick={handleDismissTicket}
                className="inline-flex flex-1 items-center justify-center rounded-lg border border-stone-200 px-3 py-2 text-xs font-medium whitespace-nowrap text-stone-500 transition hover:bg-stone-100 hover:text-stone-800 sm:flex-none"
              >
                {isCompletedTicket
                  ? t("Close", "Tutup", "மூடு")
                  : t("Dismiss", "Tutup", "மூடு")}
              </button>
            </div>

            {settings.duitnowQrUrl &&
              !(isCompletedTicket && liveTicket.paymentStatus === "paid") && (
              <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t border-stone-100 pt-4 sm:flex-row">
                <div className="text-xs text-stone-600">
                  {t(
                    "Paying via QR? Scan DuitNow QR for",
                    "Bayar guna QR? Imbas QR DuitNow sebanyak",
                    "QR மூலம் பணம் செலுத்துகிறீர்களா? DuitNow QR-ஐ ஸ்கேன் செய்யவும்:"
                  )}{" "}
                  <span className="font-semibold text-stone-900">
                    {settings.currency} {liveTicket.totalPrice.toFixed(2)}
                  </span>{" "}
                  {t(
                    "and show the receipt to your barber.",
                    "dan tunjukkan resit kepada barber anda.",
                    "மேலும் ரசீதை உங்கள் சிகை அலங்காரரிடம் காட்டவும்."
                  )}
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.duitnowQrUrl}
                  alt="Shop DuitNow QR"
                  className="h-28 w-28 shrink-0 rounded-lg border border-stone-200 bg-white object-contain p-1.5"
                />
              </div>
            )}
          </section>
          );
        })()}

        {/* Live Barber Floor Status */}
        <section className="space-y-4">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
              {t("Real-Time Availability", "Status Semasa", "நேரடி நிலவரம்")}
            </div>
            <h2 className="mt-1 text-lg font-semibold text-stone-900">
              {t("Barber Floor Status", "Status Kerusi Barber", "இருக்கை நிலை")}
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {onDutyBarbers.map((barber) => (
              <div
                key={barber.id}
                className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold tracking-wider text-stone-700">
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
                      <div className="text-sm font-semibold text-stone-900">
                        {barber.name}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {translateSpecialty(barber.specialty, t)}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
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
                            ? "bg-rose-600"
                            : barber.dutyStatus === "break"
                              ? "bg-amber-500"
                              : "bg-emerald-600"
                      }`}
                    />
                    {!isShopOpen
                      ? t("Off", "Tutup", "மூடல்")
                      : barber.isBusy
                        ? t("Busy", "Sibuk", "வேலையில்")
                        : barber.dutyStatus === "break"
                          ? t("On Break", "Rehat", "இடைவேளை")
                          : t("Available", "Tersedia", "காலி")}
                  </span>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs">
                  {!isShopOpen ? (
                    <div className="flex items-center justify-between text-stone-500">
                      <span>{t("Chair", "Kerusi", "இருக்கை")}</span>
                      <span className="font-medium text-stone-500">
                        {t("Shop closed", "Kedai tutup", "கடை மூடியுள்ளது")}
                      </span>
                    </div>
                  ) : barber.isBusy && barber.currentJob ? (
                    <>
                      <div className="flex items-center justify-between text-stone-500">
                        <span>{t("Active", "Aktif", "செயலில்")}</span>
                        <span className="font-mono text-stone-800">
                          #{barber.currentJob.ticketCode}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-stone-500">
                        <span>{t("Est. free in", "Angg. siap", "சுமார் நேரம்")}</span>
                        <span className="font-semibold tabular-nums text-[#8C6239]">
                          ~{barber.remainingMin} min
                        </span>
                      </div>
                    </>
                  ) : barber.isBusy ? (
                    <div className="flex items-center justify-between text-stone-500">
                      <span>{t("Chair", "Kerusi", "இருக்கை")}</span>
                      <span className="font-medium text-rose-700">
                        {t("With customer", "Bersama pelanggan", "வாடிக்கையாளருடன்")}
                      </span>
                    </div>
                  ) : barber.dutyStatus === "break" ? (
                    <div className="flex items-center justify-between text-stone-500">
                      <span>{t("Chair", "Kerusi", "இருக்கை")}</span>
                      <span className="font-medium text-amber-800">
                        {t("Taking a short break", "Rehat sebentar", "சிறு இடைவேளை")}
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-stone-500">
                      <span>{t("Chair", "Kerusi", "இருக்கை")}</span>
                      <span className="font-medium text-emerald-700">
                        {t("Ready now", "Sedia sekarang", "இப்போது தயார்")}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-stone-500">
                    <span>{t("Queued", "Giliran", "வரிசையில்")}</span>
                    <span className="tabular-nums text-stone-800">
                      {barber.waitingCount}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3-Step Walk-In / Pre-Book Form */}
        <section
          id="book-now"
          ref={bookNowRef}
          className="scroll-mt-20 rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:p-8"
        >
          <form onSubmit={handleSubmitBooking} className="space-y-8">
            <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-4 sm:flex-row sm:items-center">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
                  {bookingType === "walk_in"
                    ? t("Walk-In Queue", "Giliran Walk-In", "நேரடி வரிசை")
                    : t("Pre-Book Slot", "Tempah Slot", "முன்பதிவு நேரம்")}
                </div>
                <h2 className="mt-1 text-xl font-semibold text-stone-900">
                  {t(
                    "Select Service & Barber",
                    "Pilih Servis & Barber",
                    "சேவை & சிகை அலங்காரரைத் தேர்ந்தெடுக்கவும்"
                  )}
                </h2>
              </div>

              {isProPlan && (
                <div className="grid w-full grid-cols-2 rounded-lg border border-stone-200 bg-stone-100 p-1 sm:inline-flex sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setBookingType("walk_in")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      bookingType === "walk_in"
                        ? "bg-[#113C2D] text-white"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t("Walk-In Now", "Walk-In Sekarang", "இப்போது நேரடி")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingType("pre_book")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                      bookingType === "pre_book"
                        ? "bg-[#113C2D] text-white"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    {t("Pre-Book Slot", "Tempah Slot", "முன்பதிவு")}
                  </button>
                </div>
              )}
            </div>

            {state.peakAdvisor && state.peakAdvisor.sampleSize >= 5 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/90 px-4 py-2.5 text-[11px] text-stone-600">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[#113C2D]" />
                  <span>
                    <strong className="text-stone-800">
                      {t("AI Quiet Hours", "AI Waktu Tenang", "AI அமைதி நேரம்")}
                      :
                    </strong>{" "}
                    {state.peakAdvisor.quietHoursLabel}{" "}
                    <span className="text-stone-500">
                      ({t("usually <10m wait", "biasanya tunggu <10m", "பொதுவாக <10 நிமிடம்")})
                    </span>
                  </span>
                </span>
                <span className="text-stone-500">
                  {t("Peak:", "Puncak:", "நெரிசல்:")}{" "}
                  <strong className="text-stone-700">
                    {state.peakAdvisor.peakHoursLabel}
                  </strong>
                </span>
              </div>
            )}

            {walkInBlocked && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 sm:flex-row sm:items-center">
                <div>
                  <strong>
                    {t(
                      "Shop is currently closed",
                      "Kedai sedang tutup",
                      "கடை தற்போது மூடியுள்ளது"
                    )}
                  </strong>{" "}
                  ({settings.openHours}).{" "}
                  {t(
                    "Walk-in check-in is only available during working hours.",
                    "Daftar masuk walk-in hanya dibuka semasa waktu operasi.",
                    "நேரடி பதிவு கடை திறந்திருக்கும் நேரத்தில் மட்டுமே கிடைக்கும்."
                  )}
                </div>
                {isProPlan && (
                  <button
                    type="button"
                    onClick={() => setBookingType("pre_book")}
                    className="shrink-0 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                  >
                    {t(
                      "Pre-Book Future Slot",
                      "Tempah Slot Akan Datang",
                      "எதிர்கால நேரத்தை முன்பதிவு செய்"
                    )}
                  </button>
                )}
              </div>
            )}

            {bookingType === "pre_book" && (
              <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#113C2D]">
                  {t(
                    "Choose Future Date & Time",
                    "Pilih Tarikh & Masa Akan Datang",
                    "தேதி மற்றும் நேரத்தைத் தேர்ந்தெடுக்கவும்"
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs text-stone-600">
                      {t("Date *", "Tarikh *", "தேதி *")}
                    </label>
                    <input
                      type="date"
                      value={preBookDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setPreBookDate(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-stone-600">
                      {t("Time Slot *", "Slot Masa *", "நேரம் *")}
                    </label>
                    <select
                      value={effectivePreBookTime}
                      onChange={(e) => setPreBookTime(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    >
                      {preBookSlots.map((slotTime) => {
                        const taken = isSlotTaken(slotTime);
                        return (
                          <option key={slotTime} value={slotTime} disabled={taken}>
                            {taken
                              ? `${slotTime} — ${t("Booked", "Ditempah", "பதிவானது")}`
                              : slotTime}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {selectedSlotTaken && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    {t(
                      "Selected slot is already booked for this barber. Please choose another available time or barber.",
                      "Slot yang dipilih sudah ditempah untuk barber ini. Sila pilih masa atau barber lain.",
                      "தேர்ந்தெடுத்த நேரம் ஏற்கனவே முன்பதிவு செய்யப்பட்டுள்ளது. வேறு நேரம் அல்லது சிகை அலங்காரரைத் தேர்ந்தெடுக்கவும்."
                    )}
                  </div>
                )}

                <div className="text-[11px] text-stone-500">
                  {t(
                    "Automatic WhatsApp/SMS reminders are sent",
                    "Peringatan WhatsApp/SMS automatik dihantar",
                    "தானியங்கி WhatsApp/SMS நினைவூட்டல்கள் அனுப்பப்படும்:"
                  )}{" "}
                  <span className="font-medium text-stone-700">
                    {t(
                      "3 hours, 1 hour, and 30 minutes",
                      "3 jam, 1 jam, dan 30 minit",
                      "3 மணி, 1 மணி மற்றும் 30 நிமிடம்"
                    )}
                  </span>{" "}
                  {t(
                    "before your slot. Slots are held for",
                    "sebelum slot anda. Slot dipegang selama",
                    "முன்பே. நேரம் காத்திருப்பு:"
                  )}{" "}
                  <span className="font-medium text-stone-700">
                    {settings.gracePeriodMin}{" "}
                    {t("minutes", "minit", "நிமிடங்கள்")}
                  </span>{" "}
                  {t(
                    "after your scheduled time.",
                    "selepas masa tempahan anda.",
                    "உங்கள் நேரத்திற்குப் பிறகு."
                  )}
                </div>
              </div>
            )}

            {/* Step 1: Services */}
            <div className="space-y-3">
              <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-700">
                  <Scissors className="h-3.5 w-3.5 text-[#113C2D]" />
                  {t("1. Services", "1. Servis", "1. சேவைகள்")}
                </div>
                {categories.length > 2 && (
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                          selectedCategory === cat
                            ? "border-[#113C2D] bg-[#113C2D] text-white"
                            : "border-stone-200 bg-white text-stone-600 hover:border-stone-300 hover:text-stone-900"
                        }`}
                      >
                        {translateCategory(cat, t)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredServices.map((service) => {
                  const selected = selectedServiceIds.includes(service.id);
                  const translatedSvc = translateDefaultService(
                    service.name,
                    service.description,
                    t
                  );
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => toggleService(service.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]"
                          : "border-stone-200 bg-white hover:border-stone-300"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
                            {translateCategory(service.category, t)}
                          </div>
                          <div className="mt-0.5 text-sm font-semibold text-stone-900">
                            {translatedSvc.name}
                          </div>
                        </div>
                        <div
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                            selected
                              ? "border-[#113C2D] bg-[#113C2D] text-white"
                              : "border-stone-300 text-transparent"
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </div>
                      </div>
                      {translatedSvc.description && (
                        <p className="mt-2 text-xs leading-relaxed text-stone-500">
                          {translatedSvc.description}
                        </p>
                      )}
                      <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 text-xs">
                        <span className="inline-flex items-center gap-1 tabular-nums text-stone-500">
                          <Clock className="h-3 w-3" />
                          {service.durationMin} {t("min", "min", "நிமிடம்")}
                        </span>
                        <span className="font-semibold tabular-nums text-stone-900">
                          {settings.currency} {service.price}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* AI Smart Service Upsell (only shown when Owner toggled ON + add-ons exist) */}
              {suggestedUpsells.length > 0 && (
                <div className="mt-4 rounded-xl border border-[#113C2D]/15 bg-[#F4F7F5] p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#113C2D]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t(
                      "Recommended Quick Add-Ons",
                      "Tambahan Pantas Disyorkan",
                      "பரிந்துரைக்கப்பட்ட கூடுதல் சேவைகள்"
                    )}
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {suggestedUpsells.map((u) => {
                      const added = selectedUpsellIds.includes(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => toggleUpsell(u.id)}
                          className={`flex flex-col justify-between rounded-lg border p-3 text-left transition ${
                            added
                              ? "border-[#113C2D] bg-white ring-1 ring-[#113C2D]"
                              : "border-stone-200 bg-white hover:border-stone-300"
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold text-stone-900">
                              {t(
                                `Add ${u.name} for +${settings.currency} ${u.price}?`,
                                `Tambah ${u.name} (+${settings.currency} ${u.price})?`,
                                `${u.name} சேர்க்கவா (+${settings.currency} ${u.price})?`
                              )}
                            </div>
                            {u.pitch && (
                              <p className="mt-1 text-[11px] leading-snug text-stone-500">
                                {u.pitch}
                              </p>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-center justify-between text-[11px]">
                            <span className="tabular-nums text-stone-500">
                              +{u.durationMin} min
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                added
                                  ? "bg-[#113C2D] text-white"
                                  : "bg-stone-100 text-stone-700"
                              }`}
                            >
                              {added
                                ? t("Added", "Ditambah", "சேர்க்கப்பட்டது")
                                : t("+ Add", "+ Tambah", "+ சேர்")}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Barber */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-700">
                <UserCheck className="h-3.5 w-3.5 text-[#113C2D]" />
                {t("2. Barber Preference", "2. Pilihan Barber", "2. சிகை அலங்காரர் தேர்வு")}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setSelectedBarberId(null)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                    selectedBarberId === null
                      ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]"
                      : "border-stone-200 bg-white hover:border-stone-300"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 bg-stone-100 text-stone-700">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-stone-900">
                        {t(
                          "First Available",
                          "Mana-mana Tersedia",
                          "முதலில் காலியாக இருப்பவர்"
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {t(
                          "Auto-assign shortest wait",
                          "Agihan automatik paling pantas",
                          "குறைந்த காத்திருப்பு தானாக தேர்வு"
                        )}
                      </div>
                    </div>
                  </div>
                </button>

                {onDutyBarbers.map((barber) => {
                  const selected = selectedBarberId === barber.id;
                  const bookedAtSelectedSlot =
                    bookingType === "pre_book" &&
                    isBarberBusyAtSlot(
                      barber.id,
                      selectedSlotMs,
                      slotDurationMin
                    );
                  return (
                    <button
                      key={barber.id}
                      type="button"
                      onClick={() => setSelectedBarberId(barber.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        selected
                          ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]"
                          : "border-stone-200 bg-white hover:border-stone-300"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-700">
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
                            <div className="text-sm font-semibold text-stone-900">
                              {barber.name}
                            </div>
                            <div className="text-[11px] text-stone-500">
                              {translateSpecialty(barber.specialty, t)}
                              {(barber.learnedCutsCount ?? 0) >= 3 &&
                              barber.avgCutMin
                                ? ` • ~${barber.avgCutMin}m avg`
                                : ""}
                            </div>
                          </div>
                        </div>

                        {bookedAtSelectedSlot ? (
                          <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
                            {t("Booked at", "Ditempah", "பதிவு:")}{" "}
                            {effectivePreBookTime}
                          </span>
                        ) : (
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              !isShopOpen
                                ? "border-stone-200 bg-stone-100 text-stone-500"
                                : barber.isBusy
                                  ? "border-rose-200 bg-rose-50 text-rose-700"
                                  : barber.dutyStatus === "break"
                                    ? "border-amber-200 bg-amber-50 text-amber-800"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {!isShopOpen
                              ? t("Off", "Tutup", "மூடல்")
                              : barber.isBusy
                                ? t("Busy", "Sibuk", "வேலையில்")
                                : barber.dutyStatus === "break"
                                  ? t("On Break", "Rehat", "இடைவேளை")
                                  : t("Available", "Tersedia", "காலி")}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 text-[11px] tabular-nums text-stone-500">
                        {!isShopOpen
                          ? t(
                              "Shop closed — pre-book for working hours",
                              "Kedai tutup — tempah untuk waktu operasi",
                              "கடை மூடியுள்ளது — திறக்கும் நேரத்திற்கு முன்பதிவு செய்யவும்"
                            )
                          : barber.isBusy && barber.currentJob
                            ? t(
                                `Busy • ~${barber.estimatedWaitMin}m est. wait (${barber.waitingCount} queued)`,
                                `Sibuk • ~${barber.estimatedWaitMin}m angg. tunggu (${barber.waitingCount} giliran)`,
                                `வேலையில் • ~${barber.estimatedWaitMin} நிமிடம் (${barber.waitingCount} வரிசையில்)`
                              )
                            : barber.isBusy
                              ? t(
                                  "Busy right now",
                                  "Sedang sibuk sekarang",
                                  "தற்போது வேலையில் உள்ளார்"
                                )
                              : barber.dutyStatus === "break"
                                ? t(
                                    "On break • wait may be longer",
                                    "Sedang rehat • masa tunggu mungkin lebih lama",
                                    "இடைவேளையில் • சற்று காத்திருக்க நேரிடலாம்"
                                  )
                                : barber.waitingCount > 0
                                  ? t(
                                      `${barber.waitingCount} queued • ~${barber.estimatedWaitMin}m wait`,
                                      `${barber.waitingCount} giliran • ~${barber.estimatedWaitMin}m tunggu`,
                                      `${barber.waitingCount} வரிசையில் • ~${barber.estimatedWaitMin} நிமிடம்`
                                    )
                                  : t(
                                      "Available immediately",
                                      "Tersedia serta-merta",
                                      "உடனடியாக கிடைக்கும்"
                                    )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {bookingType === "walk_in" &&
                isShopOpen &&
                selectedBarberId !== null &&
                (() => {
                  const chosen = onDutyBarbers.find(
                    (b) => b.id === selectedBarberId
                  );
                  const openZeroWait = onDutyBarbers.find(
                    (b) =>
                      b.id !== selectedBarberId &&
                      !b.isBusy &&
                      b.dutyStatus === "available" &&
                      b.waitingCount === 0
                  );
                  if (
                    !chosen ||
                    !openZeroWait ||
                    (chosen.estimatedWaitMin < 25 &&
                      !(chosen.isBusy && chosen.waitingCount >= 1))
                  ) {
                    return null;
                  }
                  return (
                    <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-2 text-xs text-amber-950">
                        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#113C2D]" />
                        <span>
                          <strong>
                            {t(
                              "AI Zero-Wait Suggestion:",
                              "Cadangan AI Tanpa Tunggu:",
                              "AI காத்திருப்பு இல்லாத பரிந்துரை:"
                            )}
                          </strong>{" "}
                          {t(
                            `${chosen.name} has ${chosen.waitingCount} ahead (~${chosen.estimatedWaitMin}m). ${openZeroWait.name} is open right now — switch to ${openZeroWait.name} for zero wait?`,
                            `${chosen.name} ada ${chosen.waitingCount} di hadapan (~${chosen.estimatedWaitMin}m). ${openZeroWait.name} tersedia sekarang — tukar ke ${openZeroWait.name} tanpa tunggu?`,
                            `${chosen.name} க்கு ${chosen.waitingCount} பேர் காத்திருக்கின்றனர் (~${chosen.estimatedWaitMin} நிமிடம்). ${openZeroWait.name} இப்போது காலியாக உள்ளார் — ${openZeroWait.name} க்கு மாறவா?`
                          )}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBarberId(openZeroWait.id)}
                        className="shrink-0 rounded-lg bg-[#113C2D] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0C2C21]"
                      >
                        {t(
                          `Switch to ${openZeroWait.name}`,
                          `Tukar ke ${openZeroWait.name}`,
                          `${openZeroWait.name} க்கு மாறு`
                        )}
                      </button>
                    </div>
                  );
                })()}
            </div>

            {/* Step 3: Details */}
            <div className="space-y-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-stone-700">
                {t("3. Guest Details", "3. Maklumat Pelanggan", "3. வாடிக்கையாளர் விவரம்")}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    {t("Name *", "Nama *", "பெயர் *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t(
                      "Enter your name",
                      "Masukkan nama anda",
                      "உங்கள் பெயரை உள்ளிடவும்"
                    )}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    {t(
                      "WhatsApp / Phone Number *",
                      "Nombor WhatsApp / Telefon *",
                      "WhatsApp / தொலைபேசி எண் *"
                    )}
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    required
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value.replace(/[^0-9]/g, ""))
                    }
                    placeholder={t(
                      "e.g. 0123456789",
                      "cth. 0123456789",
                      "எ.கா. 0123456789"
                    )}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
              </div>

              {/* Returning Customer Auto-Fill Banner */}
              {phoneDigits.length >= 9 &&
                returningLookup?.phone === phoneDigits &&
                returningLookup.profile.found && (
                  <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#113C2D]/25 bg-[#113C2D]/[0.04] px-4 py-3 sm:flex-row sm:items-center">
                    <div className="text-xs text-stone-700">
                      <span className="font-semibold text-[#113C2D]">
                        {t("Welcome back", "Selamat kembali", "மீண்டும் வருக")},{" "}
                        {returningLookup.profile.customerName}!
                      </span>{" "}
                      <span className="text-stone-500">
                        ({returningLookup.profile.visitsCount}{" "}
                        {returningLookup.profile.visitsCount === 1
                          ? t("visit", "lawatan", "வருகை")
                          : t("visits", "lawatan", "வருகைகள்")}
                        )
                      </span>
                      {returningLookup.profile.lastServiceNames && (
                        <div className="mt-0.5 text-[11px] text-stone-600">
                          {t("Usual:", "Biasa:", "வழக்கம்:")}{" "}
                          <span className="font-medium text-stone-800">
                            {returningLookup.profile.lastServiceNames}
                          </span>
                          {returningLookup.profile.lastBarberName
                            ? ` • ${returningLookup.profile.lastBarberName}`
                            : ""}
                        </div>
                      )}
                    </div>
                    {returningLookup.profile.lastServiceIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const validSvcIds =
                            returningLookup.profile.lastServiceIds.filter(
                              (id) => state.services.some((s) => s.id === id)
                            );
                          if (validSvcIds.length > 0) {
                            setSelectedServiceIds(validSvcIds);
                          }
                          if (
                            returningLookup.profile.lastBarberId &&
                            onDutyBarbers.some(
                              (b) =>
                                b.id === returningLookup.profile.lastBarberId
                            )
                          ) {
                            setSelectedBarberId(
                              returningLookup.profile.lastBarberId
                            );
                          }
                        }}
                        className="shrink-0 rounded-lg bg-[#113C2D] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#0C2C21]"
                      >
                        {t(
                          "Use Usual & Barber",
                          "Guna Servis & Barber Biasa",
                          "வழக்கமான சேவையைத் தேர்ந்தெடு"
                        )}
                      </button>
                    )}
                  </div>
                )}

              {/* Digital Loyalty Stamp Card (Auto-Detect by Phone — Owner Toggle) */}
              {isProPlan && settings.loyaltyEnabled && (
                <div>
                  {phoneDigits.length < 9 ? (
                    <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50/80 px-3.5 py-2 text-[11px] text-stone-600">
                      <Award className="h-3.5 w-3.5 shrink-0 text-[#113C2D]" />
                      <span>
                        {t(
                          "Enter your phone number to auto-check your loyalty stamps.",
                          "Masukkan nombor telefon untuk semak cop kesetiaan anda secara automatik.",
                          "உங்கள் விசுவாச முத்திரைகளைச் சரிபார்க்க தொலைபேசி எண்ணை உள்ளிடவும்."
                        )}
                      </span>
                    </div>
                  ) : loyaltyLoading && !loyaltyStatus ? (
                    <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-stone-50/80 px-3.5 py-2.5 text-[11px] text-stone-500">
                      <Award className="h-3.5 w-3.5 shrink-0 text-[#113C2D]" />
                      <span>
                        {t(
                          "Checking loyalty card...",
                          "Menyemak kad kesetiaan...",
                          "விசுவாச அட்டை சரிபார்க்கப்படுகிறது..."
                        )}
                      </span>
                    </div>
                  ) : loyaltyStatus?.enabled ? (
                    <div
                      className={`rounded-xl border p-4 transition ${
                        loyaltyStatus.rewardReady
                          ? "border-emerald-300 bg-emerald-50/70"
                          : "border-stone-200 bg-white"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                            <Award className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-stone-900">
                              {settings.shopName} —{" "}
                              {t("Loyalty Card", "Kad Kesetiaan", "விசுவாச அட்டை")}
                            </div>
                            <div className="text-[11px] text-stone-500">
                              {loyaltyStatus.found
                                ? loyaltyStatus.rewardReady
                                  ? t(
                                      "Reward unlocked and ready to use!",
                                      "Ganjaran dibuka dan sedia digunakan!",
                                      "பரிசு தயார்! இப்போது பயன்படுத்தலாம்."
                                    )
                                  : t(
                                      `${Math.max(0, loyaltyStatus.stampsRequired - loyaltyStatus.stamps)} more stamp(s) to unlock reward`,
                                      `${Math.max(0, loyaltyStatus.stampsRequired - loyaltyStatus.stamps)} lagi cop untuk buka ganjaran`,
                                      `பரிசுக்கு இன்னும் ${Math.max(0, loyaltyStatus.stampsRequired - loyaltyStatus.stamps)} முத்திரை(கள்) தேவை`
                                    )
                                : t(
                                    "New card created — earn +1 stamp after your cut",
                                    "Kad baharu dicipta — dapat +1 cop selepas gunting",
                                    "புதிய அட்டை உருவாக்கப்பட்டது — முடி வெட்டிய பின் +1 முத்திரை"
                                  )}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-stone-900">
                          {loyaltyStatus.stamps} / {loyaltyStatus.stampsRequired}{" "}
                          {t("Stamps", "Cop", "முத்திரைகள்")}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {Array.from({
                          length: Math.min(10, loyaltyStatus.stampsRequired),
                        }).map((_, idx) => {
                          const filled = idx < loyaltyStatus.stamps;
                          return (
                            <div
                              key={idx}
                              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                                filled
                                  ? "bg-[#113C2D] text-white shadow-sm"
                                  : "border border-dashed border-stone-300 bg-stone-50 text-stone-400"
                              }`}
                            >
                              {filled ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                idx + 1
                              )}
                            </div>
                          );
                        })}
                        {loyaltyStatus.stampsRequired > 10 && (
                          <span className="text-[10px] font-medium text-stone-500">
                            +{loyaltyStatus.stampsRequired - 10} more
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5 text-[11px]">
                        <span className="font-medium text-stone-700">
                          {t("Reward:", "Ganjaran:", "பரிசு:")}{" "}
                          <span className="font-semibold text-[#113C2D]">
                            {loyaltyStatus.rewardLabel ||
                              settings.loyaltyRewardLabel}
                          </span>
                        </span>
                        {!loyaltyStatus.rewardReady && (
                          <span className="text-stone-500">
                            {t("Auto-linked to", "Dipaut ke", "இணைக்கப்பட்ட எண்:")}{" "}
                            {phoneDigits}
                          </span>
                        )}
                      </div>

                      {loyaltyStatus.rewardReady && (
                        <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-white px-3 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={redeemLoyalty}
                              onChange={(e) =>
                                setRedeemLoyalty(e.target.checked)
                              }
                              className="h-4 w-4 rounded border-emerald-400 accent-[#113C2D]"
                            />
                            <div>
                              <div className="text-xs font-semibold text-emerald-900">
                                {t(
                                  "Reward Unlocked — Redeem Now",
                                  "Ganjaran Dibuka — Tebus Sekarang",
                                  "பரிசு தயார் — இப்போது பெறுங்கள்"
                                )}
                              </div>
                              <div className="text-[11px] text-emerald-700">
                                {loyaltyStatus.rewardLabel ||
                                  settings.loyaltyRewardLabel}
                              </div>
                            </div>
                          </div>
                          {(loyaltyStatus.discountAmount ||
                            settings.loyaltyDiscountAmount) > 0 && (
                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-900">
                              -{settings.currency}{" "}
                              {loyaltyStatus.discountAmount ||
                                settings.loyaltyDiscountAmount}
                            </span>
                          )}
                        </label>
                      )}
                    </div>
                  ) : null}
                </div>
              )}

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-stone-600">
                <input
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#113C2D]"
                />
                <span>
                  {t(
                    "Notify me via WhatsApp / SMS when my turn is ready, for pre-booking reminders, and shop promotions.",
                    "Maklumkan saya melalui WhatsApp / SMS apabila giliran saya tiba, peringatan tempahan, dan promosi kedai.",
                    "என் முறை வரும்போது, முன்பதிவு நினைவூட்டல்கள் மற்றும் கடை சலுகைகளுக்கு WhatsApp / SMS மூலம் அறிவிக்கவும்."
                  )}
                </span>
              </label>

              {/* AI Haircut & Beard Style Recommender (Pro / Trial / Enterprise) */}
              {isProPlan && (
              <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#113C2D]" />
                    <div>
                      <div className="text-xs font-semibold text-stone-900">
                        {t(
                          "AI Haircut & Beard Style Recommender (Optional)",
                          "Cadangan Gaya Rambut & Janggut AI (Pilihan)",
                          "AI சிகை & தாடி ஸ்டைல் பரிந்துரை (விருப்பம்)"
                        )}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {t(
                          "Get style suggestions & attach a note straight to your barber's floor card.",
                          "Dapatkan cadangan gaya & lampirkan nota terus kepada barber anda.",
                          "ஸ்டைல் பரிந்துரைகளைப் பெற்று உங்கள் சிகை அலங்காரருக்கு நேரடியாக அனுப்புங்கள்."
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAiOpen((v) => !v)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100"
                  >
                    {aiOpen
                      ? t("Hide AI Stylist", "Sorok Stylist AI", "AI ஸ்டைலிஸ்டை மறை")
                      : t("Try AI Stylist", "Cuba Stylist AI", "AI ஸ்டைலிஸ்டை முயற்சி")}
                  </button>
                </div>

                {aiOpen && (
                  <div className="mt-4 space-y-3 border-t border-stone-200 pt-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-stone-600">
                          {t("Face Shape", "Bentuk Muka", "முக வடிவம்")}
                        </label>
                        <select
                          value={faceShape}
                          onChange={(e) => setFaceShape(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                        >
                          <option value="Oval">Oval</option>
                          <option value="Round">Round</option>
                          <option value="Square">Square</option>
                          <option value="Heart">Heart</option>
                          <option value="Diamond">Diamond</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-stone-600">
                          {t("Hair Type", "Jenis Rambut", "முடி வகை")}
                        </label>
                        <select
                          value={hairType}
                          onChange={(e) => setHairType(e.target.value)}
                          className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                        >
                          <option value="Straight">Straight</option>
                          <option value="Wavy">Wavy</option>
                          <option value="Curly">Curly</option>
                          <option value="Thick">Thick</option>
                          <option value="Thin / Receding">Thin / Receding</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-medium text-stone-600">
                          {t(
                            "Selfie / Reference (Optional)",
                            "Swafoto / Rujukan (Pilihan)",
                            "புகைப்படம் / மாதிரி (விருப்பம்)"
                          )}
                        </label>
                        <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-100">
                          <Camera className="h-3.5 w-3.5" />
                          {selfieDataUrl
                            ? t("Photo Attached", "Foto Dilampirkan", "புகைப்படம் இணைக்கப்பட்டது")
                            : t("Upload Photo", "Muat Naik Foto", "புகைப்படம் பதிவேற்று")}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file || file.size > 2 * 1024 * 1024) return;
                              const reader = new FileReader();
                              reader.onload = () =>
                                setSelfieDataUrl(String(reader.result ?? ""));
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={aiLoading}
                      onClick={async () => {
                        setAiLoading(true);
                        try {
                          const res = await fetch("/api/ai/style-recommend", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              slug,
                              faceShape,
                              hairType,
                              imageDataUrl: selfieDataUrl,
                            }),
                          });
                          const data = await res.json();
                          if (res.ok && Array.isArray(data.suggestions)) {
                            setAiSuggestions(data.suggestions);
                          }
                        } finally {
                          setAiLoading(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {aiLoading
                        ? t("Analyzing...", "Menganalisis...", "பகுப்பாய்வு செய்கிறது...")
                        : t(
                            "Get AI Style Suggestions",
                            "Dapatkan Cadangan Gaya AI",
                            "AI ஸ்டைல் பரிந்துரைகளைப் பெறுங்கள்"
                          )}
                    </button>

                    {aiSuggestions.length > 0 && (
                      <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50/70 p-2.5">
                        <div className="flex items-center justify-between px-1 text-[11px] font-medium text-stone-500">
                          <span>
                            {aiSuggestions.length}{" "}
                            {t(
                              "tailored styles — scroll to browse",
                              "gaya sesuai — skrol untuk lihat",
                              "பொருத்தமான ஸ்டைல்கள் — பார்க்க ஸ்க்ரோல் செய்யவும்"
                            )}
                          </span>
                          <span>
                            {t(
                              "Tap photo to zoom",
                              "Tekan gambar untuk besarkan",
                              "படத்தை தட்டி பெரிதாக்கவும்"
                            )}
                          </span>
                        </div>
                        <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1 sm:grid sm:max-h-[380px] sm:grid-cols-2 sm:gap-2.5 sm:space-y-0">
                        {aiSuggestions.map((s) => {
                          const chosen = styleNote === s.barberNote;
                          return (
                            <div
                              key={s.title}
                              className={`flex items-start gap-3 rounded-xl border p-2.5 text-left transition ${
                                chosen
                                  ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]"
                                  : "border-stone-200 bg-white hover:border-stone-300"
                              }`}
                            >
                              {s.imageUrl && (
                                <button
                                  type="button"
                                  onClick={() => setPreviewAiStyle(s)}
                                  className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100"
                                  title={t(
                                    "Tap to enlarge photo",
                                    "Tekan untuk besarkan gambar",
                                    "படத்தை பெரிதாக்க தட்டவும்"
                                  )}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={s.imageUrl}
                                    alt={s.title}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                  <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center text-[9px] font-semibold text-white">
                                    {t("Zoom", "Besarkan", "பெரிதாக்கு")}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setStyleNote(s.barberNote)}
                                className="flex min-w-0 flex-1 flex-col justify-between text-left"
                              >
                                <div>
                                  <div className="text-xs font-semibold text-stone-900">
                                    {s.title}
                                  </div>
                                  <div className="mt-0.5 text-[11px] font-medium text-[#113C2D]">
                                    {t("Beard:", "Janggut:", "தாடி:")} {s.beard}
                                  </div>
                                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-stone-500">
                                    {s.reason}
                                  </p>
                                </div>
                                <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-700">
                                  {chosen
                                    ? t(
                                        "✓ Attached to Ticket",
                                        "✓ Dilampirkan ke Tiket",
                                        "✓ டிக்கெட்டில் இணைக்கப்பட்டது"
                                      )
                                    : t(
                                        "Tap to Select",
                                        "Tekan untuk Pilih",
                                        "தேர்ந்தெடுக்க தட்டவும்"
                                      )}
                                </div>
                              </button>
                            </div>
                          );
                        })}
                        </div>
                      </div>
                    )}

                    {previewAiStyle && previewAiStyle.imageUrl && (
                      <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                        onClick={() => setPreviewAiStyle(null)}
                      >
                        <div
                          className="w-full max-w-md overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="relative aspect-square w-full bg-stone-100">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewAiStyle.imageUrl}
                              alt={previewAiStyle.title}
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setPreviewAiStyle(null)}
                              aria-label="Close preview"
                              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="space-y-2 p-4">
                            <div className="text-sm font-bold text-stone-900">
                              {previewAiStyle.title}
                            </div>
                            <div className="text-xs font-medium text-[#113C2D]">
                              {t("Beard:", "Janggut:", "தாடி:")}{" "}
                              {previewAiStyle.beard}
                            </div>
                            <p className="text-xs leading-relaxed text-stone-600">
                              {previewAiStyle.reason}
                            </p>
                            <div className="flex items-center gap-2 pt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setStyleNote(previewAiStyle.barberNote);
                                  setPreviewAiStyle(null);
                                }}
                                className="flex-1 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                              >
                                {t(
                                  "Select This Style",
                                  "Pilih Gaya Ini",
                                  "இந்த ஸ்டைலைத் தேர்ந்தெடு"
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewAiStyle(null)}
                                className="rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50"
                              >
                                {t("Close", "Tutup", "மூடு")}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-stone-600">
                        {t(
                          "Barber Style Note (Sent to Barber's Floor Card)",
                          "Nota Gaya Barber (Dihantar ke Kad Barber)",
                          "சிகை குறிப்பு (சிகை அலங்காரருக்கு அனுப்பப்படும்)"
                        )}
                      </label>
                      <input
                        type="text"
                        value={styleNote}
                        onChange={(e) => setStyleNote(e.target.value)}
                        placeholder={t(
                          "e.g. Mid taper fade, keep top textured",
                          "cth. Mid taper fade, bahagian atas bertekstur",
                          "எ.கா. Mid taper fade, மேலே சற்று நீளமாக"
                        )}
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>
              )}

              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50 p-4 sm:flex-row sm:items-center">
                <div className="space-y-0.5">
                  <div className="text-[11px] uppercase tracking-wider text-stone-500">
                    {t("Summary", "Ringkasan", "சுருக்கம்")}
                  </div>
                  <div className="text-sm font-semibold tabular-nums text-stone-900">
                    {selectedServices.length > 0 ? (
                      appliedLoyaltyDiscount > 0 ? (
                        <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span>
                            {selectedServices.length}{" "}
                            {t("service(s)", "servis", "சேவை(கள்)")} •{" "}
                            {totalDurationMin} min •
                          </span>
                          <span className="text-xs font-normal text-stone-400 line-through">
                            {settings.currency} {totalPrice}
                          </span>
                          <span className="text-[#113C2D]">
                            {settings.currency} {finalTotalPrice}
                          </span>
                        </span>
                      ) : (
                        `${selectedServices.length} ${t("service(s)", "servis", "சேவை(கள்)")} • ${totalDurationMin} min • ${settings.currency} ${totalPrice}`
                      )
                    ) : (
                      t(
                        "Select at least one service",
                        "Pilih sekurang-kurangnya satu servis",
                        "குறைந்தபட்சம் ஒரு சேவையைத் தேர்ந்தெடுக்கவும்"
                      )
                    )}
                  </div>
                  {appliedLoyaltyDiscount > 0 && (
                    <div className="text-[11px] font-medium text-emerald-700">
                      {t(
                        "Loyalty Reward applied:",
                        "Ganjaran Kesetiaan:",
                        "விசுவாச தள்ளுபடி:"
                      )}{" "}
                      -{settings.currency} {appliedLoyaltyDiscount}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={
                    submitting ||
                    selectedServices.length === 0 ||
                    walkInBlocked ||
                    blockReason !== null
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#113C2D] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
                >
                  {blockReason !== null
                    ? t(
                        "Booking Paused",
                        "Tempahan Dihentikan",
                        "முன்பதிவு நிறுத்தப்பட்டது"
                      )
                    : walkInBlocked
                      ? t(
                          "Shop Closed for Walk-In",
                          "Kedai Tutup untuk Walk-In",
                          "நேரடி பதிவுக்கு கடை மூடியுள்ளது"
                        )
                      : submitting
                        ? t("Submitting...", "Menghantar...", "அனுப்புகிறது...")
                        : t(
                            "Confirm Queue Ticket",
                            "Sahkan Tiket Giliran",
                            "வரிசை டிக்கெட்டை உறுதிப்படுத்து"
                          )}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </form>
        </section>
      </main>

      {langPopupOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-lang-modal-title"
          onClick={handleCloseLangPopup}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleCloseLangPopup}
              aria-label="Close language selector"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5 flex flex-col items-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-[#113C2D] text-white shadow-xs">
                {settings.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={settings.logoUrl}
                    alt={settings.shopName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Globe className="h-5 w-5" />
                )}
              </div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#113C2D]">
                {settings.shopName}
              </div>
              <h2
                id="qr-lang-modal-title"
                className="mt-1 text-lg font-bold tracking-tight text-stone-900"
              >
                Choose Your Language
              </h2>
              <p className="mt-1 text-xs text-stone-500">
                Pilih Bahasa • மொழியைத் தேர்ந்தெடுக்கவும்
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    code: "en" as const,
                    title: "English",
                    subtitle: "Continue in English",
                    badge: "EN",
                  },
                  {
                    code: "bm" as const,
                    title: "Bahasa Melayu",
                    subtitle: "Teruskan dalam Bahasa Melayu",
                    badge: "BM",
                  },
                  {
                    code: "ta" as const,
                    title: "தமிழ்",
                    subtitle: "தமிழில் தொடரவும்",
                    badge: "தமிழ்",
                  },
                ] as const
              ).map((option) => {
                const isActive = lang === option.code;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => handleSelectQrLanguage(option.code)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3.5 text-left transition ${
                      isActive
                        ? "border-[#113C2D] bg-[#113C2D]/5 ring-1 ring-[#113C2D]/15"
                        : "border-stone-200 bg-white hover:border-[#113C2D]/40 hover:bg-stone-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg px-2 text-xs font-semibold ${
                          isActive
                            ? "bg-[#113C2D] text-white"
                            : "bg-stone-100 text-stone-700"
                        }`}
                      >
                        {option.badge}
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-stone-900">
                          {option.title}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {option.subtitle}
                        </div>
                      </div>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "text-[#113C2D]" : "text-stone-400"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={settings.shopName}
        slug={slug}
        logoUrl={settings.logoUrl}
        openHours={settings.openHours}
        address={settings.address}
      />
    </div>
  );
}
