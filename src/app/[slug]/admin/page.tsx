"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Minus,
  Play,
  Plus,
  Save,
  Scissors,
  Settings,
  Trash2,
  UserPlus,
  Users,
  XCircle,
  AlertCircle,
  Banknote,
  QrCode,
  MessageCircle,
  X,
  Lock,
  Bell,
  Calendar,
  AlertTriangle,
  Search,
  Music,
  Camera,
  Trophy,
  Sparkles,
  Download,
  Printer,
  Copy,
  Mail,
  HelpCircle,
  Volume2,
  TrendingDown,
  TrendingUp,
  Activity,
} from "lucide-react";
import { useLiveShopState } from "@/lib/useLiveShopState";
import { compressImageFile } from "@/lib/imageCompress";
import {
  TV_VOICE_STORAGE_KEY,
  buildCalloutPhrase,
  formatVoiceLabel,
  getCuratedVoices,
  pickBestVoice,
  playDingDongBell,
} from "@/lib/voiceCallout";
import {
  getDaysUntilExpiry,
  getMaxBarbers,
  getRenewalDueAt,
  getShopBlockReason,
  getSubscriptionHealth,
  getTrialDaysLeft,
  hasProFeatures,
  isTrialExpired,
} from "@/lib/plans";
import { DEMO_SHOP_SLUG } from "@/lib/demoGuard";
import { useLanguage } from "@/lib/i18n";
import { TopNav } from "@/components/TopNav";
import { QrModal } from "@/components/QrModal";
import { AdminGuideModal } from "@/components/AdminGuideModal";
import type {
  BarberDutyStatus,
  Booking,
  DailySummaryMetrics,
  Service,
  ServiceUpsell,
} from "@/lib/types";

type AdminTab =
  | "floor"
  | "music"
  | "services"
  | "customers"
  | "reports"
  | "branches"
  | "barbers";

export default function TenantAdminPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { t } = useLanguage();
  const { slug } = use(params);
  const router = useRouter();
  const { state, loading, notFound, connected, refresh, applyState } =
    useLiveShopState(slug);
  const [tab, setTab] = useState<AdminTab>("floor");
  const [qrOpen, setQrOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [checkoutBooking, setCheckoutBooking] = useState<Booking | null>(null);
  const [duitnowQrInput, setDuitnowQrInput] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);

  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [ownerPinGateInput, setOwnerPinGateInput] = useState("");
  const [ownerPinError, setOwnerPinError] = useState<string | null>(null);
  const [verifyingOwnerPin, setVerifyingOwnerPin] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (sessionStorage.getItem(`barbers_pin_${slug}`) === "1") {
        setUnlocked(true);
      }
      if (sessionStorage.getItem(`barbers_owner_${slug}`) === "1") {
        setOwnerUnlocked(true);
      }
    }
  }, [slug]);

  useEffect(() => {
    if (!unlocked || !state || typeof window === "undefined") return;
    if (localStorage.getItem(`barbers_admin_guide_${slug}`) === "1") return;
    const id = setTimeout(() => {
      setGuideOpen(true);
    }, 350);
    return () => clearTimeout(id);
  }, [unlocked, state, slug]);

  const [editingServices, setEditingServices] = useState<
    Record<number, Partial<Service>>
  >({});

  const [newServiceName, setNewServiceName] = useState("");
  const [newServiceDesc, setNewServiceDesc] = useState("");
  const [newServicePrice, setNewServicePrice] = useState("25");
  const [newServiceDuration, setNewServiceDuration] = useState("30");
  const [newServiceCategory, setNewServiceCategory] = useState("Haircut");

  const [newBarberName, setNewBarberName] = useState("");
  const [newBarberSpecialty, setNewBarberSpecialty] = useState("");
  const [newBarberCommissionPct, setNewBarberCommissionPct] = useState("50");
  const [newBarberAvatarUrl, setNewBarberAvatarUrl] = useState("");
  const [addWalkInOpen, setAddWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInServiceIds, setWalkInServiceIds] = useState<number[]>([]);
  const [walkInBarberId, setWalkInBarberId] = useState("");
  const [walkInStyleNote, setWalkInStyleNote] = useState("");
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [rankingPeriod, setRankingPeriod] = useState<"month" | "today" | "all">("month");
  const [commissionRate, setCommissionRate] = useState("50");
  const [aiWaLang, setAiWaLang] = useState<"manglish" | "bm" | "en">("manglish");
  const [aiWaCampaign, setAiWaCampaign] = useState<"inactive" | "payday" | "raya" | "weekend">("inactive");
  const [aiWaCustomer, setAiWaCustomer] = useState<{
    id: number;
    name: string;
    phone: string;
  } | null>(null);
  const [aiWaDraft, setAiWaDraft] = useState("");
  const [aiWaLoading, setAiWaLoading] = useState(false);

  const [summaryLang, setSummaryLang] = useState<"en" | "bm">("en");
  const [summaryText, setSummaryText] = useState("");
  const [summaryMetrics, setSummaryMetrics] = useState<DailySummaryMetrics | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryEmailing, setSummaryEmailing] = useState(false);
  const [summarySource, setSummarySource] = useState("");

  const [newUpsellName, setNewUpsellName] = useState("");
  const [newUpsellPrice, setNewUpsellPrice] = useState("15");
  const [newUpsellDuration, setNewUpsellDuration] = useState("10");
  const [newUpsellCategory, setNewUpsellCategory] = useState("All");
  const [newUpsellPitch, setNewUpsellPitch] = useState("");
  const [editingUpsellId, setEditingUpsellId] = useState<number | null>(null);
  const [editUpsellName, setEditUpsellName] = useState("");
  const [editUpsellPrice, setEditUpsellPrice] = useState("15");
  const [editUpsellDuration, setEditUpsellDuration] = useState("10");
  const [editUpsellCategory, setEditUpsellCategory] = useState("All");
  const [editUpsellPitch, setEditUpsellPitch] = useState("");
  const [upsellSaving, setUpsellSaving] = useState(false);

  const [branchName, setBranchName] = useState("");
  const [branchSlug, setBranchSlug] = useState("");
  const [branchSlugTouched, setBranchSlugTouched] = useState(false);
  const [branchAddress, setBranchAddress] = useState("");
  const [branchPhone, setBranchPhone] = useState("");
  const [branchOpenTime, setBranchOpenTime] = useState("10:00");
  const [branchCloseTime, setBranchCloseTime] = useState("22:00");
  const [branchBarbers, setBranchBarbers] = useState("Aiman, Hakim");
  const [branchSaving, setBranchSaving] = useState(false);

  const [loyaltyStampsInput, setLoyaltyStampsInput] = useState<string | null>(null);
  const [loyaltyRewardLabelInput, setLoyaltyRewardLabelInput] = useState<string | null>(null);
  const [loyaltyDiscountInput, setLoyaltyDiscountInput] = useState<string | null>(null);
  const [loyaltySaving, setLoyaltySaving] = useState(false);

  const [shopNameInput, setShopNameInput] = useState<string | null>(null);
  const [defaultDurInput, setDefaultDurInput] = useState<string | null>(null);
  const [openTimeInput, setOpenTimeInput] = useState<string | null>(null);
  const [closeTimeInput, setCloseTimeInput] = useState<string | null>(null);
  const [gracePeriodInput, setGracePeriodInput] = useState<string | null>(null);
  const [adminPinInput, setAdminPinInput] = useState<string | null>(null);
  const [ownerPinInput, setOwnerPinInput] = useState<string | null>(null);
  const [voiceCalloutInput, setVoiceCalloutInput] = useState<boolean | null>(null);
  const [voiceChoiceInput, setVoiceChoiceInput] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<
    SpeechSynthesisVoice[]
  >([]);
  const [testingVoiceStep, setTestingVoiceStep] = useState<
    null | "call_1" | "wait" | "call_2"
  >(null);
  const testAudioCtxRef = useRef<AudioContext | null>(null);
  const testTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const testGenRef = useRef(0);

  const stopVoiceTest = useCallback(() => {
    testGenRef.current += 1;
    for (const timer of testTimersRef.current) {
      clearTimeout(timer);
    }
    testTimersRef.current = [];
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech errors
      }
    }
    setTestingVoiceStep(null);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      setAvailableVoices(getCuratedVoices(synth.getVoices()));
    };
    loadVoices();
    const onVoicesChanged = () => loadVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", onVoicesChanged);
    } else {
      synth.onvoiceschanged = onVoicesChanged;
    }
    return () => {
      if (typeof synth.removeEventListener === "function") {
        synth.removeEventListener("voiceschanged", onVoicesChanged);
      } else if (synth.onvoiceschanged === onVoicesChanged) {
        synth.onvoiceschanged = null;
      }
      stopVoiceTest();
      if (
        testAudioCtxRef.current &&
        testAudioCtxRef.current.state !== "closed"
      ) {
        void testAudioCtxRef.current.close().catch(() => {});
        testAudioCtxRef.current = null;
      }
    };
  }, [stopVoiceTest]);

  useEffect(() => {
    try {
      sessionStorage.removeItem(`barbers_qr_mode_${slug}`);
    } catch {
      // Ignore storage errors
    }
  }, [slug]);

  const [youtubeUrlInput, setYoutubeUrlInput] = useState<string | null>(null);
  const [ytQuery, setYtQuery] = useState("");
  const [ytSearching, setYtSearching] = useState(false);
  const [ytResults, setYtResults] = useState<
    {
      videoId: string;
      title: string;
      channel: string;
      duration: string;
      thumbnail: string;
      url: string;
    }[]
  >([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setError(null);
    setTimeout(() => setToast(null), 3000);
  };

  const handleToggleUpsell = async (next: boolean) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ upsellEnabled: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update Smart Upsell setting.");
      return;
    }
    if (data.state) applyState(data.state);
    else await refresh();
    showToast(
      next
        ? "Smart Service Upsell turned ON (visible to customers)"
        : "Smart Service Upsell turned OFF (hidden from customers)"
    );
  };

  const handleToggleDailySummary = async (next: boolean) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dailySummaryEnabled: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update Daily Summary setting.");
      return;
    }
    if (data.state) applyState(data.state);
    else await refresh();
    showToast(
      next
        ? "Auto-email closing summary enabled (sent after close time)"
        : "Auto-email closing summary disabled"
    );
  };

  const handleToggleLoyalty = async (next: boolean) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ loyaltyEnabled: next }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to update loyalty card setting.");
      return;
    }
    if (data.state) applyState(data.state);
    else await refresh();
    showToast(
      next
        ? "Digital Loyalty Card turned ON (auto-detected by phone number)"
        : "Digital Loyalty Card turned OFF (hidden from customers)"
    );
  };

  const handleSaveLoyaltyOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) return;
    setLoyaltySaving(true);
    setError(null);
    try {
      const stampsReq = Math.min(
        20,
        Math.max(
          2,
          Math.round(
            Number(
              loyaltyStampsInput ?? state.settings.loyaltyStampsRequired ?? 5
            ) || 5
          )
        )
      );
      const rewardLabel = (
        loyaltyRewardLabelInput ?? state.settings.loyaltyRewardLabel ?? ""
      ).trim();
      const discountAmt = Math.max(
        0,
        Number(
          loyaltyDiscountInput ?? state.settings.loyaltyDiscountAmount ?? 10
        ) || 0
      );
      const res = await fetch(`/api/s/${slug}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loyaltyStampsRequired: stampsReq,
          loyaltyRewardLabel: rewardLabel || "RM 10 Off Your Next Cut",
          loyaltyDiscountAmount: discountAmt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save loyalty offer.");
        return;
      }
      if (data.state) applyState(data.state);
      else await refresh();
      setLoyaltyStampsInput(null);
      setLoyaltyRewardLabelInput(null);
      setLoyaltyDiscountInput(null);
      showToast("Loyalty offer updated");
    } finally {
      setLoyaltySaving(false);
    }
  };

  const handleSaveUpsell = async (payload: {
    id?: number;
    name: string;
    pitch?: string;
    price: number;
    durationMin: number;
    triggerCategory: string;
    isActive: boolean;
  }) => {
    if (!payload.name.trim()) return false;
    setUpsellSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/s/${slug}/upsells`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save upsell add-on.");
        return false;
      }
      if (data.state) applyState(data.state);
      else await refresh();
      showToast(payload.id ? "Add-on updated" : "Add-on added");
      return true;
    } finally {
      setUpsellSaving(false);
    }
  };

  const handleDeleteUpsell = async (id: number) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/upsells?id=${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to delete add-on.");
      return;
    }
    if (data.state) applyState(data.state);
    else await refresh();
    showToast("Add-on removed");
  };

  const handleSeedStarterUpsells = async () => {
    const seeds = [
      {
        name: "Hot Towel Beard Trim",
        pitch: "Finish your cut with a steaming towel & sharp beard line-up.",
        price: 15,
        durationMin: 10,
        triggerCategory: "Haircut",
      },
      {
        name: "Cooling Scalp Detox Wash",
        pitch: "Mint shampoo cleanse & quick head massage after clipping.",
        price: 12,
        durationMin: 10,
        triggerCategory: "All",
      },
      {
        name: "Razor Line-Up & Eyebrow Tidy",
        pitch: "Crisp hairline detailing and neat eyebrow cleanup.",
        price: 10,
        durationMin: 10,
        triggerCategory: "All",
      },
    ];
    for (const s of seeds) {
      await handleSaveUpsell({ ...s, isActive: true });
    }
  };

  const handleGenerateDailySummary = async (sendEmail = false) => {
    if (!state) return;
    setError(null);
    if (sendEmail) setSummaryEmailing(true);
    else setSummaryLoading(true);
    try {
      const topToday = [...state.barberStats].sort(
        (a, b) => b.todayRevenue - a.todayRevenue || b.todayCuts - a.todayCuts
      )[0];
      const repeatCount = state.customers.filter((c) => c.visitsCount > 1).length;
      const newCount = state.customers.filter((c) => c.visitsCount <= 1).length;
      const noShowCount = state.customers.reduce(
        (sum, c) => sum + (c.noShowCount || 0),
        0
      );
      const demoMetrics: DailySummaryMetrics | undefined =
        slug === DEMO_SHOP_SLUG
          ? {
              dateLabel: new Date().toLocaleDateString("en-MY", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
              dateIso: new Date().toISOString().slice(0, 10),
              currency: state.settings.currency,
              shopName: state.settings.shopName,
              totalRevenue: state.todayRevenue,
              cashRevenue: state.todayCashRevenue,
              qrRevenue: state.todayQrRevenue,
              paidCuts: state.todayPaidCount,
              topBarberName:
                topToday && topToday.todayRevenue > 0
                  ? topToday.barberName
                  : null,
              topBarberRevenue: topToday?.todayRevenue ?? 0,
              topBarberCuts: topToday?.todayCuts ?? 0,
              repeatCustomers: repeatCount,
              newCustomers: newCount,
              noShows: noShowCount,
              cancelled: 0,
            }
          : undefined;

      const res = await fetch("/api/ai/daily-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          lang: summaryLang,
          sendEmail,
          demoMetrics,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to generate daily summary.");
        return;
      }
      setSummaryText(data.summary ?? "");
      setSummaryMetrics(data.metrics ?? null);
      setSummarySource(data.source ?? "");
      if (sendEmail) {
        showToast(
          data.demo
            ? "Demo closing summary simulated (no email sent)"
            : data.emailSent
              ? `Closing summary emailed to ${state.settings.email}`
              : "Closing summary generated (configure Resend in /admin to email)"
        );
      } else {
        showToast("AI daily closing summary ready");
      }
    } catch {
      setError("Network error while generating closing summary.");
    } finally {
      setSummaryLoading(false);
      setSummaryEmailing(false);
    }
  };

  const handleUnlockPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setVerifyingPin(true);
    try {
      const res = await fetch(`/api/s/${slug}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput }),
      });
      if (!res.ok) {
        setPinError("Incorrect staff PIN.");
        return;
      }
      sessionStorage.setItem(`barbers_pin_${slug}`, "1");
      setUnlocked(true);
      setPinInput("");
    } catch {
      setPinError("Network error.");
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleLockConsole = () => {
    sessionStorage.removeItem(`barbers_pin_${slug}`);
    sessionStorage.removeItem(`barbers_owner_${slug}`);
    setUnlocked(false);
    setOwnerUnlocked(false);
  };

  const handleUnlockOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerPinError(null);
    setVerifyingOwnerPin(true);
    try {
      const res = await fetch(`/api/s/${slug}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: ownerPinGateInput, role: "owner" }),
      });
      if (!res.ok) {
        setOwnerPinError("Incorrect Owner PIN.");
        return;
      }
      sessionStorage.setItem(`barbers_owner_${slug}`, "1");
      setOwnerUnlocked(true);
      setOwnerPinGateInput("");
    } catch {
      setOwnerPinError("Network error.");
    } finally {
      setVerifyingOwnerPin(false);
    }
  };

  const handleDeleteBarber = async (id: number, name: string) => {
    const res = await fetch(`/api/s/${slug}/barbers?id=${id}`, {
      method: "DELETE",
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`Removed staff "${name}"`);
      if (d.state) applyState(d.state);
      else await refresh();
    } else {
      setError(d.error ?? "Failed to remove staff");
    }
  };

  const openAddWalkInModal = () => {
    setWalkInName("");
    setWalkInPhone("");
    setWalkInBarberId("");
    setWalkInStyleNote("");
    setWalkInError(null);
    const firstActive = (state?.services ?? []).find((s) => s.isActive);
    setWalkInServiceIds(firstActive ? [firstActive.id] : []);
    setAddWalkInOpen(true);
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setWalkInError(null);
    if (!walkInName.trim()) {
      setWalkInError("Please enter the customer's name.");
      return;
    }
    if (walkInServiceIds.length === 0) {
      setWalkInError("Please select at least one service.");
      return;
    }
    setWalkInSubmitting(true);
    try {
      const res = await fetch(`/api/s/${slug}/bookings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: walkInName.trim(),
          customerPhone: walkInPhone.trim(),
          marketingOptIn: Boolean(walkInPhone.trim()),
          barberId: walkInBarberId ? Number(walkInBarberId) : null,
          serviceIds: walkInServiceIds,
          bookingType: "walk_in",
          styleNote: walkInStyleNote.trim(),
          staffAssisted: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWalkInError(data.error ?? "Failed to add walk-in customer.");
        return;
      }
      setAddWalkInOpen(false);
      setWalkInName("");
      setWalkInPhone("");
      setWalkInServiceIds([]);
      setWalkInBarberId("");
      setWalkInStyleNote("");
      showToast(
        `Added #${data.booking?.ticketCode ?? ""} (${walkInName.trim()}) to queue`
      );
      await refresh();
    } catch {
      setWalkInError("Network error. Please try again.");
    } finally {
      setWalkInSubmitting(false);
    }
  };

  const handleBookingAction = async (
    bookingId: number,
    action: "start" | "complete" | "checkout" | "cancel" | "no_show" | "reassign",
    barberId?: number | null,
    paymentMethod?: "cash" | "duitnow_qr" | "card"
  ) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, barberId, paymentMethod }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Action failed");
      return;
    }
    if (action === "checkout" || action === "complete") {
      setCheckoutBooking(null);
    }
    showToast(
      action === "start"
        ? "Job started — barber marked Busy"
        : action === "complete" || action === "checkout"
          ? `Payment recorded (${paymentMethod ?? "cash"}) — next customer notified`
          : action === "no_show"
            ? "Marked No-Show — slot released & customer flagged"
            : action === "cancel"
              ? "Ticket cancelled"
              : "Barber reassigned"
    );
    if (data.state) {
      applyState(data.state);
    } else {
      await refresh();
    }
  };

  const handleNoShowAndCallNext = async (
    currentBookingId: number,
    barberId: number,
    nextBookingId?: number
  ) => {
    setError(null);
    const res = await fetch(`/api/s/${slug}/bookings/${currentBookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "no_show" }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to mark No-Show");
      return;
    }
    if (nextBookingId) {
      const nextRes = await fetch(`/api/s/${slug}/bookings/${nextBookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start", barberId }),
      });
      const nextData = await nextRes.json().catch(() => ({}));
      if (nextRes.ok) {
        showToast("Marked No-Show & called next customer");
        if (nextData.state) applyState(nextData.state);
        else await refresh();
        return;
      }
    }
    showToast("Marked No-Show — chair is now open");
    if (data.state) applyState(data.state);
    else await refresh();
  };

  const handleRunMonthlyReminders = async (includeAllForDemo: boolean) => {
    const res = await fetch(`/api/s/${slug}/reminders/monthly`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ includeAllForDemo }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(
        `Sent ${data.count} monthly haircut reminder(s) ("hair getting long enough")`
      );
      await refresh();
    } else {
      setError(data.error ?? "Failed to send reminders");
    }
  };

  const handleRunPreBookReminders = async () => {
    const res = await fetch(`/api/s/${slug}/reminders/prebook`, {
      method: "POST",
    });
    const data = await res.json();
    if (res.ok) {
      showToast(
        `Checked upcoming pre-bookings — sent ${data.count} reminder(s) (3h / 1h / 30m)`
      );
      await refresh();
    } else {
      setError(data.error ?? "Failed to check pre-book reminders");
    }
  };

  const getServiceDraft = (service: Service): Service => ({
    ...service,
    ...(editingServices[service.id] ?? {}),
  });

  const updateServiceDraft = (id: number, patch: Partial<Service>) => {
    setEditingServices((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), ...patch },
    }));
  };

  const handleSaveService = async (service: Service) => {
    const draft = getServiceDraft(service);
    const res = await fetch(`/api/s/${slug}/services`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setEditingServices((prev) => {
        const copy = { ...prev };
        delete copy[service.id];
        return copy;
      });
      showToast(`Saved "${draft.name}" (${draft.durationMin} min)`);
      if (data.state) applyState(data.state);
      else await refresh();
    } else {
      setError(data.error ?? "Failed to save service");
    }
  };

  const handleDeleteService = async (id: number, name: string) => {
    const res = await fetch(`/api/s/${slug}/services?id=${id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`Deleted "${name}"`);
      if (data.state) applyState(data.state);
      else await refresh();
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServiceName.trim()) return;
    const res = await fetch(`/api/s/${slug}/services`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newServiceName.trim(),
        description: newServiceDesc.trim(),
        price: Number(newServicePrice) || 25,
        durationMin: Number(newServiceDuration) || 30,
        category: newServiceCategory,
        isActive: true,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewServiceName("");
      setNewServiceDesc("");
      setNewServicePrice("25");
      setNewServiceDuration(String(state?.settings.defaultDurationMin ?? 30));
      showToast("Service added");
      if (data.state) applyState(data.state);
      else await refresh();
    }
  };

  const handleSetBarberStatus = async (
    barber: { id: number; name: string },
    nextStatus: BarberDutyStatus
  ) => {
    const labelMap: Record<BarberDutyStatus, string> = {
      available: "Available",
      busy: "Busy",
      break: "On Break",
      on_leave: "On Leave",
    };
    const res = await fetch(`/api/s/${slug}/barbers`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: barber.id,
        dutyStatus: nextStatus,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`${barber.name} is now ${labelMap[nextStatus]}`);
      if (data.state) applyState(data.state);
      else await refresh();
    } else if (data.error) {
      showToast(String(data.error));
    }
  };

  const handleBarberPhotoUpload = async (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast("Photo must be under 5 MB");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 360, 0.82);
      onLoaded(compressed);
    } catch {
      showToast("Failed to process image");
    }
  };

  const handleUpdateBarberAvatar = async (
    b: {
      id: number;
      name: string;
      specialty: string;
      avatarColor: string;
      isOnDuty: boolean;
      dutyStatus?: BarberDutyStatus;
    },
    avatarUrl: string
  ) => {
    const res = await fetch(`/api/s/${slug}/barbers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: b.id,
        name: b.name,
        specialty: b.specialty,
        avatarColor: b.avatarColor,
        avatarUrl,
        isOnDuty: b.isOnDuty,
        dutyStatus: b.dutyStatus ?? (b.isOnDuty ? "available" : "on_leave"),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`Updated photo for ${b.name}`);
      if (data.state) applyState(data.state);
      else await refresh();
    }
  };

  const handleUpdateBarberCommission = async (
    b: { id: number; name: string; specialty: string; avatarColor: string; isOnDuty: boolean; dutyStatus?: BarberDutyStatus },
    pct: number
  ) => {
    const clamped = Math.min(100, Math.max(0, Math.round(pct)));
    const res = await fetch(`/api/s/${slug}/barbers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: b.id,
        name: b.name,
        specialty: b.specialty,
        avatarColor: b.avatarColor,
        dutyStatus: b.dutyStatus ?? (b.isOnDuty ? "available" : "on_leave"),
        commissionPct: clamped,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(`${b.name} commission updated to ${clamped}%`);
      if (data.state) applyState(data.state);
      else await refresh();
    } else {
      setError(data.error ?? "Failed to update commission.");
    }
  };

  const handleAddBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBarberName.trim()) return;
    setError(null);
    const res = await fetch(`/api/s/${slug}/barbers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newBarberName.trim(),
        specialty: newBarberSpecialty.trim() || "Master Barber",
        avatarColor: "#113C2D",
        avatarUrl: newBarberAvatarUrl,
        isOnDuty: true,
        commissionPct: Math.min(
          100,
          Math.max(0, Number(newBarberCommissionPct) || 50)
        ),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNewBarberName("");
      setNewBarberSpecialty("");
      setNewBarberCommissionPct("50");
      setNewBarberAvatarUrl("");
      showToast("Barber added");
      if (data.state) applyState(data.state);
      else await refresh();
    } else {
      setError(data.error ?? "Failed to add barber.");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) return;
    const res = await fetch(`/api/s/${slug}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shopName: shopNameInput ?? state.settings.shopName,
        defaultDurationMin: Number(
          defaultDurInput ?? state.settings.defaultDurationMin
        ),
        openTime: openTimeInput ?? state.settings.openTime,
        closeTime: closeTimeInput ?? state.settings.closeTime,
        ...(duitnowQrInput !== null ? { duitnowQrUrl: duitnowQrInput } : {}),
        youtubeUrl: youtubeUrlInput ?? state.settings.youtubeUrl,
        gracePeriodMin: Number(
          gracePeriodInput ?? state.settings.gracePeriodMin
        ),
        voiceCalloutEnabled:
          voiceCalloutInput ?? state.settings.voiceCalloutEnabled,
        voiceCalloutVoice:
          voiceChoiceInput ?? state.settings.voiceCalloutVoice ?? "",
        ...(adminPinInput ? { adminPin: adminPinInput } : {}),
        ...(ownerPinInput ? { ownerPin: ownerPinInput } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setAdminPinInput(null);
      setOwnerPinInput(null);
      setDuitnowQrInput(null);
      showToast("Settings saved");
      if (data.state) applyState(data.state);
      else await refresh();
    }
  };

  const handleTestVoice = () => {
    if (testingVoiceStep !== null) {
      stopVoiceTest();
      return;
    }
    if (typeof window === "undefined") return;

    testGenRef.current += 1;
    const gen = testGenRef.current;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    let ctx: AudioContext | null = null;
    if (AudioCtx) {
      try {
        if (
          !testAudioCtxRef.current ||
          testAudioCtxRef.current.state === "closed"
        ) {
          testAudioCtxRef.current = new AudioCtx();
        }
        if (testAudioCtxRef.current.state === "suspended") {
          void testAudioCtxRef.current.resume().catch(() => {});
        }
        ctx = testAudioCtxRef.current;
      } catch {
        ctx = null;
      }
    }

    const sampleBarber =
      state?.barbers.find((b) => b.isOnDuty)?.name ||
      state?.barbers[0]?.name ||
      "Aiman";
    const chosenVoiceName =
      voiceChoiceInput ?? state?.settings.voiceCalloutVoice ?? "";
    const phrase = buildCalloutPhrase("A01", "Nizar", sampleBarber);

    const schedule = (fn: () => void, ms: number) => {
      const t = setTimeout(() => {
        if (gen !== testGenRef.current) return;
        fn();
      }, ms);
      testTimersRef.current.push(t);
    };

    const runRound = (round: 1 | 2) => {
      if (gen !== testGenRef.current) return;
      setTestingVoiceStep(round === 1 ? "call_1" : "call_2");
      const chimeLeadMs = ctx ? playDingDongBell(ctx) : 1000;

      let roundDone = false;
      const finishRound = () => {
        if (roundDone || gen !== testGenRef.current) return;
        roundDone = true;
        if (round === 1) {
          setTestingVoiceStep("wait");
          schedule(() => runRound(2), 5_000);
        } else {
          setTestingVoiceStep(null);
        }
      };

      schedule(() => {
        if (!("speechSynthesis" in window)) {
          finishRound();
          return;
        }
        try {
          const synth = window.speechSynthesis;
          synth.cancel();
          const voice = pickBestVoice(synth.getVoices(), chosenVoiceName);
          const utterance = new SpeechSynthesisUtterance(phrase);
          if (voice) utterance.voice = voice;
          utterance.lang = voice?.lang || "en-GB";
          utterance.rate = 0.92;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
          utterance.onend = finishRound;
          utterance.onerror = finishRound;
          synth.speak(utterance);
          schedule(finishRound, 9_000);
        } catch {
          finishRound();
        }
      }, chimeLeadMs);
    };

    runRound(1);
  };

  const handleDuitnowUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("DuitNow QR image must be smaller than 5 MB.");
      return;
    }
    try {
      const compressed = await compressImageFile(file, 640, 0.85);
      setDuitnowQrInput(compressed);
    } catch {
      setError("Failed to process DuitNow QR image.");
    }
  };

  const handleYoutubeSearch = async () => {
    if (!ytQuery.trim()) return;
    setYtSearching(true);
    try {
      const res = await fetch(
        `/api/youtube/search?q=${encodeURIComponent(ytQuery.trim())}`
      );
      const data = await res.json();
      setYtResults(data.results ?? []);
    } catch {
      setError("Could not search YouTube right now.");
    } finally {
      setYtSearching(false);
    }
  };

  const handlePlayOnTv = async (url: string, title?: string) => {
    setYoutubeUrlInput(url);
    const res = await fetch(`/api/s/${slug}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ youtubeUrl: url }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      showToast(
        title ? `Now playing on TV: ${title}` : "TV Queue Board music updated"
      );
      if (data.state) applyState(data.state);
      else await refresh();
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
          Loading operations console...
        </div>
      </div>
    );
  }

  const {
    settings,
    barbers,
    queue,
    preBookings,
    services,
    customers,
    notifications,
    todayRevenue,
    todayCashRevenue,
    todayQrRevenue,
    todayPaidCount,
    monthRevenue,
    monthCashRevenue,
    monthQrRevenue,
    monthPaidCount,
    barberStats,
  } = state;

  const blockReason = getShopBlockReason(settings);
  if (blockReason !== null) {
    const dueAt = getRenewalDueAt(settings);
    const dueStr = dueAt
      ? new Date(dueAt).toLocaleDateString("en-MY", { dateStyle: "medium" })
      : null;
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
        <TopNav
          slug={slug}
          shopName={settings.shopName}
          logoUrl={settings.logoUrl}
          plan={settings.plan}
          trialEndsAt={settings.trialEndsAt}
          connected={connected}
        />
        <main className="mx-auto max-w-xl px-4 py-16 sm:px-6">
          <div className="rounded-2xl border border-stone-200 bg-white p-7 shadow-xs sm:p-8">
            <div className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-rose-700">
              {blockReason === "trial_expired"
                ? "Free Trial Expired"
                : blockReason === "subscription_pending"
                  ? "Payment Pending"
                  : "Subscription Expired"}
            </div>
            <h1 className="mt-4 text-xl font-bold tracking-tight text-stone-900">
              {blockReason === "trial_expired"
                ? `Your 7-day free trial for ${settings.shopName} has ended`
                : blockReason === "subscription_pending"
                  ? `Complete payment to activate ${settings.shopName}`
                  : `Your ${settings.plan.toUpperCase()} subscription has expired`}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              {blockReason === "trial_expired"
                ? `Your shop data, barbers, and services are safely saved${dueStr ? ` (expired ${dueStr})` : ""}. Subscribe to a monthly package to continue using Barbers.`
                : blockReason === "subscription_pending"
                  ? "Your account has been created and is waiting for package checkout via ToyyibPay (FPX & DuitNow QR)."
                  : `Renew your package via ToyyibPay (FPX & DuitNow QR)${dueStr ? ` (ended ${dueStr})` : ""} to restore full access immediately.`}
            </p>

            <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
              {[
                { name: "Starter", price: "RM 49/mo", note: "Up to 3 barbers" },
                { name: "Pro", price: "RM 99/mo", note: "Full suite + AI" },
                { name: "Enterprise", price: "RM 199/mo", note: "Up to 5 branches" },
              ].map((p) => (
                <div
                  key={p.name}
                  className={`rounded-xl border p-3 ${
                    p.name === "Pro"
                      ? "border-[#113C2D] bg-[#113C2D]/[0.03]"
                      : "border-stone-200 bg-stone-50"
                  }`}
                >
                  <div className="text-xs font-semibold text-stone-900">
                    {p.name}
                  </div>
                  <div className="mt-0.5 text-sm font-bold tabular-nums text-[#113C2D]">
                    {p.price}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500">
                    {p.note}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/${slug}/billing?upgrade=pro`}
                className="inline-flex flex-1 items-center justify-center rounded-lg bg-[#113C2D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0C2C21]"
              >
                Subscribe to a Package →
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg border border-stone-200 bg-white px-4 py-3 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] text-stone-900">
        <TopNav
          slug={slug}
          shopName={settings.shopName}
          logoUrl={settings.logoUrl}
          plan={settings.plan}
          trialEndsAt={settings.trialEndsAt}
          connected={connected}
        />
        <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20">
          <div className="w-full rounded-xl border border-stone-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-base font-semibold text-stone-900">
                  {t(
                    "Staff PIN Required",
                    "PIN Kakitangan Diperlukan",
                    "ஊழியர் PIN தேவை"
                  )}
                </h1>
                <p className="text-xs text-stone-500">
                  {t(
                    `Enter staff PIN to access ${settings.shopName} console & sales.`,
                    `Masukkan PIN kakitangan untuk akses konsol & jualan ${settings.shopName}.`,
                    `${settings.shopName} கட்டுப்பாட்டு அறை மற்றும் விற்பனையை அணுக PIN ஐ உள்ளிடவும்.`
                  )}
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockPin} className="space-y-4">
              <input
                type="password"
                inputMode="numeric"
                required
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder={
                  slug === "crown-blade"
                    ? "Enter PIN (demo: 1234)"
                    : "Enter Staff PIN"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-lg tracking-[0.3em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {pinError && (
                <div className="text-center text-xs text-rose-600">
                  {pinError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingPin}
                className="w-full rounded-lg bg-[#113C2D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifyingPin
                  ? t("Verifying...", "Mengesahkan...", "சரிபார்க்கிறது...")
                  : t("Unlock Console", "Buka Konsol", "கட்டுப்பாட்டைத் திற")}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F6F2] pb-20 text-stone-900">
      <TopNav
        slug={slug}
        shopName={settings.shopName}
        logoUrl={settings.logoUrl}
        plan={settings.plan}
        trialEndsAt={settings.trialEndsAt}
        connected={connected}
        onOpenQr={() => setQrOpen(true)}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {settings.plan === "trial" && (
          <div
            className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:flex-row sm:items-center ${
              isTrialExpired(settings.plan, settings.trialEndsAt)
                ? "border-rose-200 bg-rose-50 text-rose-800"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
          >
            <div>
              <strong>
                {isTrialExpired(settings.plan, settings.trialEndsAt)
                  ? t(
                      "Your 7-Day Free Trial has expired.",
                      "Percubaan Percuma 7 Hari anda telah tamat.",
                      "உங்கள் 7-நாள் இலவச சோதனை முடிவடைந்தது."
                    )
                  : t(
                      `7-Day Free Trial • ${getTrialDaysLeft(settings.trialEndsAt)} day(s) left`,
                      `Percubaan Percuma 7 Hari • ${getTrialDaysLeft(settings.trialEndsAt)} hari lagi`,
                      `7-நாள் இலவச சோதனை • ${getTrialDaysLeft(settings.trialEndsAt)} நாட்கள் மீதம்`
                    )}
              </strong>{" "}
              —{" "}
              {t(
                "Upgrade anytime to keep Pro features without interruption.",
                "Naik taraf bila-bila masa untuk kekalkan ciri Pro tanpa gangguan.",
                "தடையில்லாமல் Pro அம்சங்களைத் தொடர எப்போது வேண்டுமானாலும் மேம்படுத்தவும்."
              )}
            </div>
            <Link
              href={`/${slug}/billing?upgrade=pro`}
              className="shrink-0 rounded-lg bg-[#113C2D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0C2C21]"
            >
              {t("Upgrade Plan", "Naik Taraf Pelan", "திட்டத்தை மேம்படுத்து")}
            </Link>
          </div>
        )}

        {settings.plan !== "trial" &&
          (() => {
            const health = getSubscriptionHealth(settings);
            if (health !== "expired" && health !== "expiring_soon") return null;
            const dueAt = getRenewalDueAt(settings);
            const daysLeft = getDaysUntilExpiry(dueAt);
            const dueStr = dueAt
              ? new Date(dueAt).toLocaleDateString("en-MY", {
                  dateStyle: "medium",
                })
              : "";
            return (
              <div
                className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:flex-row sm:items-center ${
                  health === "expired"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                <div>
                  <strong>
                    {health === "expired"
                      ? `Subscription expired (${dueStr}).`
                      : `Subscription renews in ${daysLeft ?? 0} day${daysLeft === 1 ? "" : "s"} (${dueStr}).`}
                  </strong>{" "}
                  — Renew via ToyyibPay (FPX &amp; DuitNow QR) to avoid interruption to your{" "}
                  {settings.plan.toUpperCase()} shop.
                </div>
                <Link
                  href={`/${slug}/billing`}
                  className="shrink-0 rounded-lg bg-[#113C2D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0C2C21]"
                >
                  Renew via ToyyibPay
                </Link>
              </div>
            );
          })()}

        <div className="flex flex-col justify-between gap-4 border-b border-stone-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-stone-500">
                {t("Operations Console", "Konsol Operasi", "செயல்பாட்டு அறை")} •{" "}
                {settings.plan.toUpperCase()} ({settings.subscriptionStatus})
              </div>
              {settings.plan === "enterprise" &&
                (state.branches ?? []).length > 1 && (
                  <select
                    aria-label="Switch branch"
                    value={slug}
                    onChange={(e) =>
                      router.push(`/${e.target.value}/admin`)
                    }
                    className="rounded-md border border-stone-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#113C2D] focus:border-[#113C2D] focus:outline-none"
                  >
                    {(state.branches ?? []).map((b) => (
                      <option key={b.slug} value={b.slug}>
                        {b.shopName} (/{b.slug})
                      </option>
                    ))}
                  </select>
                )}
            </div>
            <h1 className="mt-0.5 text-xl font-semibold text-stone-900">
              {t(
                "Floor, Services & Settings",
                "Lantai, Servis & Tetapan",
                "தளம், சேவைகள் & அமைப்புகள்"
              )}
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              data-guide-target="floor"
              onClick={() => setTab("floor")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                tab === "floor"
                  ? "bg-[#113C2D] text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              {t("Floor", "Lantai", "தளம்")} ({queue.length})
            </button>
            <button
              type="button"
              onClick={() => {
                if (tab === "floor") setTab("barbers");
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                tab !== "floor"
                  ? "bg-[#113C2D] text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              }`}
            >
              <Settings className="h-3.5 w-3.5" />
              {t("Settings", "Tetapan", "அமைப்புகள்")}
            </button>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              title="Quick Guide"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-600 transition hover:border-[#113C2D]/40 hover:text-[#113C2D]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {t("Quick Guide", "Panduan Pantas", "விரைவு வழிகாட்டி")}
            </button>
            <button
              type="button"
              onClick={handleLockConsole}
              title="Lock Console"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-500 hover:text-stone-900"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {tab !== "floor" && (
          <div className="rounded-xl border border-stone-200 bg-white p-2 shadow-xs">
            <div className="mb-1.5 px-2 pt-1 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
              {t(
                "Settings (Owner & Admin Only)",
                "Tetapan (Pemilik & Admin Sahaja)",
                "அமைப்புகள் (உரிமையாளர் & நிர்வாகி மட்டும்)"
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {
                    key: "barbers",
                    label: t("Barbers & Shop", "Tukang Gunting & Kedai", "முடிதிருத்துநர் & கடை"),
                    icon: Settings,
                    show: true,
                  },
                  {
                    key: "services",
                    label: `${t("Services", "Servis", "சேவைகள்")} (${services.length})`,
                    icon: Scissors,
                    show: true,
                  },
                  {
                    key: "customers",
                    label: `${t("Customers", "Pelanggan", "வாடிக்கையாளர்கள்")} (${customers.length})`,
                    icon: MessageCircle,
                    show: true,
                  },
                  {
                    key: "reports",
                    label: t("Sales & Ranking", "Jualan & Kedudukan", "விற்பனை & தரவரிசை"),
                    icon: Trophy,
                    show: true,
                  },
                  {
                    key: "music",
                    label: t("TV Music", "Muzik TV", "டிவி இசை"),
                    icon: Music,
                    show: hasProFeatures(settings.plan, settings.trialEndsAt),
                  },
                  {
                    key: "branches",
                    label: `${t("Branches", "Cawangan", "கிளைகள்")} (${Math.max(1, (state.branches ?? []).length)}/5)`,
                    icon: Building2,
                    show: settings.plan === "enterprise",
                  },
                ] as const
              )
                .filter((item) => item.show)
                .map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      data-guide-target={item.key}
                      onClick={() => setTab(item.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                        tab === item.key
                          ? "bg-[#113C2D] text-white"
                          : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {toast && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </div>
        )}
        {error && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        {tab === "floor" && (
          <div className="space-y-8">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] uppercase tracking-wider text-stone-500">
                  {t(
                    "Today's Total Revenue",
                    "Jumlah Jualan Hari Ini",
                    "இன்றைய மொத்த வருமானம்"
                  )}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-[#113C2D]">
                  {settings.currency} {todayRevenue.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] uppercase tracking-wider text-stone-500">
                  {t("Cash Sales", "Jualan Tunai", "ரொக்க விற்பனை")}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
                  {settings.currency} {todayCashRevenue.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] uppercase tracking-wider text-stone-500">
                  {t(
                    "DuitNow QR Sales",
                    "Jualan DuitNow QR",
                    "DuitNow QR விற்பனை"
                  )}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-stone-900">
                  {settings.currency} {todayQrRevenue.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
                <div className="text-[11px] uppercase tracking-wider text-stone-500">
                  {t(
                    "Paid Cuts Today",
                    "Guntingan Berbayar Hari Ini",
                    "இன்று கட்டண வெட்டுகள்"
                  )}
                </div>
                <div className="mt-1 text-2xl font-bold tabular-nums text-stone-700">
                  {todayPaidCount}
                </div>
              </div>
            </div>

            {state.peakAdvisor?.isPeakNow && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#113C2D]" />
                  <span>
                    <strong>
                      {t(
                        "AI Peak Rush Alert:",
                        "Amaran AI Waktu Puncak:",
                        "AI நெரிசல் எச்சரிக்கை:"
                      )}
                    </strong>{" "}
                    {t(
                      `Peak window (${state.peakAdvisor.peakHoursLabel}) — ${queue.length} in queue. Keep ${Math.max(2, Math.min(barbers.length, 3))}+ barbers active to minimize walk-aways.`,
                      `Waktu puncak (${state.peakAdvisor.peakHoursLabel}) — ${queue.length} dalam giliran. Pastikan ${Math.max(2, Math.min(barbers.length, 3))}+ tukang gunting aktif.`,
                      `நெரிசல் நேரம் (${state.peakAdvisor.peakHoursLabel}) — ${queue.length} வரிசையில். ${Math.max(2, Math.min(barbers.length, 3))}+ சிகை அலங்காரர்கள் தயாராக இருக்கவும்.`
                    )}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-amber-800">
                  {t("Quiet:", "Tenang:", "அமைதி:")}{" "}
                  {state.peakAdvisor.quietHoursLabel}
                </span>
              </div>
            )}

            <section className="space-y-3">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {t("Active Chairs", "Kerusi Aktif", "செயலில் உள்ள நாற்காலிகள்")}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {barbers.map((barber) => {
                  const requestedIdx = queue.findIndex(
                    (q) => q.barberId === barber.id
                  );
                  const sharedBeforeRequested =
                    requestedIdx >= 0
                      ? queue
                          .slice(0, requestedIdx)
                          .filter((q) => q.barberId === null).length
                      : Infinity;
                  const otherFreeBarbersCount = barbers.filter(
                    (b) =>
                      b.id !== barber.id &&
                      b.isOnDuty &&
                      b.dutyStatus === "available" &&
                      !b.isBusy &&
                      !b.currentJob
                  ).length;
                  const prioritizeRequested =
                    requestedIdx >= 0 &&
                    sharedBeforeRequested <= otherFreeBarbersCount;
                  const nextForBarber = prioritizeRequested
                    ? queue[requestedIdx]
                    : queue.find(
                        (q) => q.barberId === barber.id || q.barberId === null
                      );
                  const isRequestedClient =
                    nextForBarber !== undefined &&
                    nextForBarber.barberId === barber.id;
                  const effectiveStatus: BarberDutyStatus = barber.currentJob
                    ? "busy"
                    : (barber.dutyStatus ??
                        (barber.isOnDuty ? "available" : "on_leave"));
                  const statusOptions: Array<{
                    value: BarberDutyStatus;
                    label: string;
                    activeClass: string;
                  }> = [
                    {
                      value: "available",
                      label: t("Available", "Tersedia", "கிடைக்கும்"),
                      activeClass:
                        "border-emerald-300 bg-emerald-50 text-emerald-800",
                    },
                    {
                      value: "busy",
                      label: t("Busy", "Sibuk", "வேலையில்"),
                      activeClass: "border-rose-300 bg-rose-50 text-rose-800",
                    },
                    {
                      value: "break",
                      label: t("Break", "Rehat", "இடைவேளை"),
                      activeClass:
                        "border-amber-300 bg-amber-50 text-amber-800",
                    },
                    {
                      value: "on_leave",
                      label: t("On Leave", "Cuti", "விடுப்பில்"),
                      activeClass:
                        "border-stone-700 bg-stone-800 text-white",
                    },
                  ];
                  return (
                    <div
                      key={barber.id}
                      className={`flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 shadow-xs transition-opacity ${
                        effectiveStatus === "on_leave" ? "opacity-60" : ""
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-sm font-semibold text-stone-900">
                              {barber.name}
                            </div>
                            {(barber.learnedCutsCount ?? 0) > 0 &&
                              barber.avgCutMin && (
                                <div className="text-[10px] tabular-nums text-stone-500">
                                  Avg ~{barber.avgCutMin}m/cut •{" "}
                                  {barber.learnedCutsCount} learned
                                </div>
                              )}
                          </div>
                          <span
                            className={`rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              effectiveStatus === "on_leave"
                                ? "border-stone-200 bg-stone-100 text-stone-500"
                                : effectiveStatus === "break"
                                  ? "border-amber-200 bg-amber-50 text-amber-800"
                                  : effectiveStatus === "busy"
                                    ? "border-rose-200 bg-rose-50 text-rose-700"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {effectiveStatus === "on_leave"
                              ? t("On Leave", "Cuti", "விடுப்பில்")
                              : effectiveStatus === "break"
                                ? t("On Break", "Rehat", "இடைவேளை")
                                : effectiveStatus === "busy"
                                  ? t("Busy", "Sibuk", "வேலையில்")
                                  : t("Available", "Tersedia", "கிடைக்கும்")}
                          </span>
                        </div>

                        {barber.currentJob ? (
                          <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <div className="font-mono font-semibold text-[#113C2D]">
                                #{barber.currentJob.ticketCode} •{" "}
                                {barber.currentJob.customerName}
                              </div>
                              {(() => {
                                const phoneKey = (
                                  barber.currentJob.customerPhone ?? ""
                                ).replace(/[^0-9]/g, "");
                                const nsCount = phoneKey
                                  ? (customers.find(
                                      (c) =>
                                        c.phone.replace(/[^0-9]/g, "") ===
                                        phoneKey
                                    )?.noShowCount ?? 0)
                                  : 0;
                                if (nsCount <= 0) return null;
                                return (
                                  <span
                                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                      nsCount >= 2
                                        ? "bg-rose-100 text-rose-800"
                                        : "bg-amber-100 text-amber-800"
                                    }`}
                                  >
                                    ⚠ {nsCount} No-Show{nsCount > 1 ? "s" : ""}
                                  </span>
                                );
                              })()}
                            </div>
                            <div className="mt-0.5 text-stone-700">
                              {barber.currentJob.serviceNames}
                            </div>
                            {barber.currentJob.styleNote && (
                              <div className="mt-1.5 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-900">
                                Style: {barber.currentJob.styleNote}
                              </div>
                            )}
                            {barber.currentJob.loyaltyRewardApplied && (
                              <div className="mt-1.5 inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                <Award className="h-3 w-3" />
                                Loyalty: {settings.loyaltyRewardLabel}
                                {barber.currentJob.loyaltyDiscountAmount > 0
                                  ? ` (-${settings.currency} ${barber.currentJob.loyaltyDiscountAmount})`
                                  : ""}
                              </div>
                            )}
                            <div className="mt-1.5 flex items-center gap-1 tabular-nums text-stone-500">
                              <Clock className="h-3 w-3" />~
                              {barber.remainingMin}m remaining
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`mt-3 rounded-lg border p-3 text-xs ${
                              effectiveStatus === "break"
                                ? "border-amber-200 bg-amber-50/60 text-amber-900"
                                : effectiveStatus === "busy"
                                  ? "border-rose-200 bg-rose-50/50 text-rose-800"
                                  : "border-stone-200 bg-stone-50 text-stone-500"
                            }`}
                          >
                            {effectiveStatus === "available"
                              ? t(
                                  "Chair open for next customer.",
                                  "Kerusi sedia untuk pelanggan seterusnya.",
                                  "அடுத்த வாடிக்கையாளருக்கு நாற்காலி தயார்."
                                )
                              : effectiveStatus === "busy"
                                ? t(
                                    "Marked busy (offline / walk-in customer).",
                                    "Ditanda sibuk (pelanggan walk-in).",
                                    "வேலையில் உள்ளது (நேரடி வாடிக்கையாளர்)."
                                  )
                                : effectiveStatus === "break"
                                  ? t(
                                      "Currently on break.",
                                      "Sedang berehat.",
                                      "தற்போது இடைவேளையில்."
                                    )
                                  : t(
                                      "Currently on leave.",
                                      "Sedang bercuti.",
                                      "தற்போது விடுப்பில்."
                                    )}
                          </div>
                        )}

                        <div className="mt-3 grid grid-cols-2 gap-1.5">
                          {statusOptions.map((opt) => {
                            const isActive = effectiveStatus === opt.value;
                            const lockedByJob =
                              barber.currentJob !== null &&
                              opt.value !== "busy";
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={lockedByJob}
                                title={
                                  lockedByJob
                                    ? "Complete active ticket before changing status"
                                    : `Set ${barber.name} to ${opt.label}`
                                }
                                onClick={() => {
                                  if (!isActive && !lockedByJob) {
                                    void handleSetBarberStatus(
                                      barber,
                                      opt.value
                                    );
                                  }
                                }}
                                className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                  isActive
                                    ? opt.activeClass
                                    : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5">
                        {barber.currentJob ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setCheckoutBooking(barber.currentJob!)
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {t(
                                "Complete & Checkout",
                                "Selesai & Bayar",
                                "முடித்து கட்டணம் பெறு"
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void handleNoShowAndCallNext(
                                  barber.currentJob!.id,
                                  barber.id,
                                  nextForBarber?.id
                                )
                              }
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              {nextForBarber
                                ? t(
                                    `No-Show & Call #${nextForBarber.ticketCode}`,
                                    `Tidak Hadir & Panggil #${nextForBarber.ticketCode}`,
                                    `வரவில்லை & அழை #${nextForBarber.ticketCode}`
                                  )
                                : t(
                                    "Mark No-Show",
                                    "Tanda Tidak Hadir",
                                    "வரவில்லை எனக் குறி"
                                  )}
                            </button>
                          </>
                        ) : nextForBarber && effectiveStatus !== "on_leave" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleBookingAction(
                                nextForBarber.id,
                                "start",
                                barber.id
                              )
                            }
                            title={
                              isRequestedClient
                                ? `Prioritized because this customer specifically requested ${barber.name}`
                                : undefined
                            }
                            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                              isRequestedClient
                                ? "border-[#113C2D]/40 bg-[#113C2D]/5 text-[#113C2D] hover:bg-[#113C2D]/10"
                                : "border-stone-300 bg-white text-stone-900 hover:bg-stone-50"
                            }`}
                          >
                            <Play className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              Start #{nextForBarber.ticketCode} •{" "}
                              {nextForBarber.customerName}
                              {isRequestedClient ? " (Requested)" : ""}
                            </span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  {t("Walk-In Queue", "Giliran Walk-In", "நேரடி வரிசை")} (
                  {queue.length})
                </h2>
                <button
                  type="button"
                  onClick={openAddWalkInModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0C2C21]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  {t(
                    "Add Walk-In Queue",
                    "Tambah Giliran Walk-In",
                    "நேரடி வரிசை சேர்"
                  )}
                </button>
              </div>
              {queue.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
                  {t(
                    "No customers currently waiting.",
                    "Tiada pelanggan sedang menunggu.",
                    "தற்போது காத்திருக்கும் வாடிக்கையாளர்கள் இல்லை."
                  )}
                </div>
              ) : (
                <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                  {queue.map((ticket) => (
                    <div
                      key={ticket.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 font-mono text-xs font-semibold text-[#113C2D]">
                          #{ticket.ticketCode}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-900">
                            <span>{ticket.customerName}</span>
                            {ticket.customerPhone && (
                              <span className="text-xs font-normal text-stone-500">
                                ({ticket.customerPhone})
                              </span>
                            )}
                            {(() => {
                              const phoneKey = (
                                ticket.customerPhone ?? ""
                              ).replace(/[^0-9]/g, "");
                              const nsCount = phoneKey
                                ? (customers.find(
                                    (c) =>
                                      c.phone.replace(/[^0-9]/g, "") ===
                                      phoneKey
                                  )?.noShowCount ?? 0)
                                : 0;
                              if (nsCount <= 0) return null;
                              return (
                                <span
                                  className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    nsCount >= 2
                                      ? "bg-rose-100 text-rose-800"
                                      : "bg-amber-100 text-amber-800"
                                  }`}
                                >
                                  ⚠ {nsCount} No-Show{nsCount > 1 ? "s" : ""}
                                </span>
                              );
                            })()}
                          </div>
                          <div className="text-xs text-stone-500">
                            {ticket.serviceNames} •{" "}
                            <span className="tabular-nums">
                              {ticket.totalDurationMin}m
                            </span>{" "}
                            •{" "}
                            <span className="tabular-nums">
                              {settings.currency} {ticket.totalPrice}
                            </span>
                          </div>
                          {ticket.styleNote && (
                            <div className="mt-1 inline-block rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                              Style: {ticket.styleNote}
                            </div>
                          )}
                          {ticket.loyaltyRewardApplied && (
                            <div className="ml-1.5 mt-1 inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <Award className="h-3 w-3" />
                              Loyalty: {settings.loyaltyRewardLabel}
                              {ticket.loyaltyDiscountAmount > 0
                                ? ` (-${settings.currency} ${ticket.loyaltyDiscountAmount})`
                                : ""}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={ticket.barberId ?? ""}
                          onChange={(e) =>
                            handleBookingAction(
                              ticket.id,
                              "reassign",
                              e.target.value ? Number(e.target.value) : null
                            )
                          }
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-700 focus:border-[#113C2D] focus:outline-none"
                        >
                          <option value="">Any Barber</option>
                          {barbers
                            .filter(
                              (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
                            )
                            .map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}{" "}
                                {b.isBusy
                                  ? "(Busy)"
                                  : b.dutyStatus === "break"
                                    ? "(On Break)"
                                    : "(Available)"}
                              </option>
                            ))}
                        </select>

                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(
                              ticket.id,
                              "start",
                              ticket.barberId
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                        >
                          <Play className="h-3 w-3" />
                          {t("Start", "Mula", "தொடங்கு")}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(ticket.id, "no_show")
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100"
                          title="Mark customer No-Show and flag phone number"
                        >
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {t("No-Show", "Tidak Hadir", "வரவில்லை")}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(ticket.id, "cancel")
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs text-stone-500 hover:border-rose-300 hover:text-rose-700"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t("Cancel", "Batal", "ரத்து செய்")}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Advance Pre-Bookings (Pro / Trial / Enterprise) */}
            {hasProFeatures(settings.plan, settings.trialEndsAt) && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-stone-500">
                  <Calendar className="h-3.5 w-3.5 text-[#113C2D]" />
                  {t(
                    "Advance Pre-Bookings",
                    "Tempahan Awal",
                    "முன்பதிவுகள்"
                  )}{" "}
                  ({(preBookings ?? []).length})
                </h2>
                <span className="text-[11px] text-stone-500">
                  {t("Grace period", "Tempoh tangguh", "சலுகை நேரம்")}:{" "}
                  {settings.gracePeriodMin}m
                </span>
              </div>
              {(preBookings ?? []).length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500">
                  {t(
                    "No upcoming pre-booked slots.",
                    "Tiada slot tempahan awal akan datang.",
                    "வரவிருக்கும் முன்பதிவுகள் இல்லை."
                  )}
                </div>
              ) : (
                <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                  {(preBookings ?? []).map((pb) => (
                    <div
                      key={pb.id}
                      className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-stone-50 font-mono text-xs font-semibold text-[#113C2D]">
                          #{pb.ticketCode}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-stone-900">
                            {pb.customerName}{" "}
                            <span className="font-mono text-xs font-normal text-stone-500">
                              ({pb.customerPhone})
                            </span>
                          </div>
                          <div className="text-xs text-stone-500">
                            {pb.scheduledAt
                              ? new Date(pb.scheduledAt).toLocaleString(
                                  "en-MY",
                                  { dateStyle: "medium", timeStyle: "short" }
                                )
                              : "Scheduled"}{" "}
                            • {pb.serviceNames} • {pb.barberName}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleBookingAction(pb.id, "start", pb.barberId)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                        >
                          <Play className="h-3 w-3" />
                          Arrived / Start
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBookingAction(pb.id, "no_show")}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs text-rose-700 hover:bg-rose-100"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          No-Show
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            )}
          </div>
        )}

        {tab === "music" && hasProFeatures(settings.plan, settings.trialEndsAt) && (
          <div className="mx-auto max-w-2xl space-y-5 rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <div>
              <h2 className="text-base font-semibold text-stone-900">
                TV Queue Board Music
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                Search any song or paste a YouTube link. After a song finishes,
                YouTube automatically plays the next related song on the Queue
                Board TV.
              </p>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={ytQuery}
                onChange={(e) => setYtQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleYoutubeSearch();
                  }
                }}
                placeholder="Search song or vibe (e.g. smooth jazz, lofi, 90s r&b)"
                className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleYoutubeSearch}
                disabled={ytSearching}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0C2C21] disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" />
                {ytSearching ? "Searching..." : "Search"}
              </button>
            </div>

            {ytResults.length > 0 && (
              <div className="max-h-72 divide-y divide-stone-200 overflow-y-auto rounded-lg border border-stone-200 bg-stone-50">
                {ytResults.map((item) => (
                  <div
                    key={item.videoId}
                    className="flex items-center justify-between gap-3 bg-white p-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="h-12 w-20 shrink-0 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-stone-900">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {item.channel} • {item.duration}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayOnTv(item.url, item.title)}
                      className="shrink-0 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                    >
                      Play on TV
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 border-t border-stone-100 pt-4">
              <div className="text-xs font-medium text-stone-700">
                Quick Presets
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handlePlayOnTv(
                      "https://www.youtube.com/watch?v=Dx5qFachd3A",
                      "Smooth Jazz"
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Smooth Jazz (Default)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handlePlayOnTv(
                      "https://www.youtube.com/watch?v=jfKfPfyJRdk",
                      "Lo-Fi Beats"
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Lo-Fi Beats
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handlePlayOnTv(
                      "https://www.youtube.com/watch?v=fEvM-OUbaKs",
                      "Cafe Jazz Radio"
                    )
                  }
                  className="rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100"
                >
                  Cafe Jazz Radio
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-stone-100 pt-4">
              <label className="block text-xs font-medium text-stone-700">
                Or Paste YouTube Video / Playlist URL
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={youtubeUrlInput ?? settings.youtubeUrl}
                  onChange={(e) => setYoutubeUrlInput(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    void handlePlayOnTv(
                      youtubeUrlInput ?? settings.youtubeUrl,
                      "Custom URL"
                    )
                  }
                  className="shrink-0 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50"
                >
                  Play Link
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === "services" && !ownerUnlocked && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Owner Access Required
                </h2>
                <p className="text-xs text-stone-500">
                  Only the shop owner can edit, add, or delete services &amp;
                  prices.
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockOwner} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                required
                value={ownerPinGateInput}
                onChange={(e) => setOwnerPinGateInput(e.target.value)}
                placeholder={
                  slug === "crown-blade"
                    ? "Owner PIN (demo: 0000)"
                    : "Enter Owner PIN"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-base tracking-[0.25em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {ownerPinError && (
                <div className="text-center text-xs text-rose-600">
                  {ownerPinError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingOwnerPin}
                className="w-full rounded-lg bg-[#113C2D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifyingOwnerPin ? "Verifying..." : "Unlock Owner Controls"}
              </button>
            </form>
          </div>
        )}

        {tab === "services" && ownerUnlocked && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4 rounded-lg border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
              <span>
                Adjust service durations (minutes) and prices below. Changes
                propagate immediately to the Customer QR page and wait-time
                estimates.
              </span>
              <button
                type="button"
                onClick={() => {
                  sessionStorage.removeItem(`barbers_owner_${slug}`);
                  setOwnerUnlocked(false);
                }}
                className="shrink-0 font-medium text-stone-500 hover:text-stone-900"
              >
                Lock Owner
              </button>
            </div>

            <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
              {services.map((service) => {
                const draft = getServiceDraft(service);
                const isDirty = Boolean(editingServices[service.id]);
                return (
                  <div
                    key={service.id}
                    className="grid gap-4 p-4 lg:grid-cols-12 lg:items-center"
                  >
                    <div className="space-y-1.5 lg:col-span-4">
                      <input
                        type="text"
                        value={draft.name}
                        onChange={(e) =>
                          updateServiceDraft(service.id, {
                            name: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-900 focus:border-[#113C2D] focus:outline-none"
                      />
                      <input
                        type="text"
                        value={draft.description}
                        onChange={(e) =>
                          updateServiceDraft(service.id, {
                            description: e.target.value,
                          })
                        }
                        placeholder="Description"
                        className="w-full rounded-lg border border-stone-200 bg-stone-50 px-3 py-1 text-xs text-stone-600 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 lg:col-span-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateServiceDraft(service.id, {
                            durationMin: Math.max(5, draft.durationMin - 5),
                          })
                        }
                        className="rounded-lg border border-stone-200 bg-stone-50 p-1.5 text-stone-600 hover:text-stone-900"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={5}
                        step={5}
                        value={draft.durationMin}
                        onChange={(e) =>
                          updateServiceDraft(service.id, {
                            durationMin: Math.max(5, Number(e.target.value)),
                          })
                        }
                        className="w-16 rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-center font-mono text-xs font-semibold tabular-nums text-[#113C2D] focus:border-[#113C2D] focus:outline-none"
                      />
                      <span className="text-xs text-stone-500">min</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateServiceDraft(service.id, {
                            durationMin: draft.durationMin + 5,
                          })
                        }
                        className="rounded-lg border border-stone-200 bg-stone-50 p-1.5 text-stone-600 hover:text-stone-900"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 lg:col-span-2">
                      <span className="text-xs text-stone-500">
                        {settings.currency}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={draft.price}
                        onChange={(e) =>
                          updateServiceDraft(service.id, {
                            price: Number(e.target.value),
                          })
                        }
                        className="w-20 rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 lg:col-span-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateServiceDraft(service.id, {
                            isActive: !draft.isActive,
                          })
                        }
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                          draft.isActive
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-stone-200 bg-stone-100 text-stone-500"
                        }`}
                      >
                        {draft.isActive ? "Active" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveService(service)}
                        className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          isDirty
                            ? "bg-[#113C2D] text-white hover:bg-[#0C2C21]"
                            : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
                        }`}
                      >
                        <Save className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteService(service.id, service.name)
                        }
                        className="rounded-lg p-1.5 text-stone-400 hover:text-rose-600"
                        aria-label="Delete service"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleAddService}
              className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
            >
              <h3 className="text-sm font-semibold text-stone-900">
                Add Service
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  required
                  placeholder="Service name"
                  value={newServiceName}
                  onChange={(e) => setNewServiceName(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Short description"
                  value={newServiceDesc}
                  onChange={(e) => setNewServiceDesc(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
                <input
                  type="number"
                  min={5}
                  step={5}
                  placeholder="Duration (min)"
                  value={newServiceDuration}
                  onChange={(e) => setNewServiceDuration(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
                <input
                  type="number"
                  min={0}
                  placeholder={`Price (${settings.currency})`}
                  value={newServicePrice}
                  onChange={(e) => setNewServicePrice(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
                <select
                  value={newServiceCategory}
                  onChange={(e) => setNewServiceCategory(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                >
                  <option value="Haircut">Haircut</option>
                  <option value="Beard">Beard</option>
                  <option value="Combo">Combo</option>
                  <option value="Add-On">Add-On</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Service
              </button>
            </form>
          </div>
        )}

        {tab === "customers" && !hasProFeatures(settings.plan, settings.trialEndsAt) && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 text-center shadow-xs">
            <h2 className="text-sm font-semibold text-stone-900">
              AI WhatsApp &amp; Auto-Reminders Require Pro
            </h2>
            <p className="mt-2 text-xs text-stone-500">
              Upgrade from Starter to Pro to unlock 3h/1h/30m &amp; 1-month
              automated reminders and AI-drafted WhatsApp promo campaigns.
            </p>
            <Link
              href={`/${slug}/billing`}
              className="mt-4 inline-flex rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Upgrade to Pro
            </Link>
          </div>
        )}

        {tab === "customers" && hasProFeatures(settings.plan, settings.trialEndsAt) && (
          <div className="space-y-8">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
              <div className="text-xs text-stone-600">
                <strong className="text-stone-900">
                  Automated Reminders Active:
                </strong>{" "}
                Pre-bookings automatically remind at{" "}
                <span className="font-medium text-stone-900">
                  3h, 1h &amp; 30m before
                </span>
                . 30-day inactive customers receive:{" "}
                <span className="italic text-stone-700">
                  &ldquo;Hey, we didn&apos;t see you for a month — for sure your
                  hair is getting long enough!&rdquo;
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRunPreBookReminders}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                >
                  <Clock className="h-3.5 w-3.5 text-[#113C2D]" />
                  Check 3h/1h/30m Due
                </button>
                <button
                  type="button"
                  onClick={() => handleRunMonthlyReminders(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                >
                  <Bell className="h-3.5 w-3.5" />
                  Run Monthly Reminder
                </button>
              </div>
            </div>

            {/* AI-Drafted WhatsApp Promo Composer */}
            <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-xs">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#113C2D]" />
                  <div>
                    <div className="text-xs font-semibold text-stone-900">
                      AI-Drafted WhatsApp Follow-Up &amp; Promo Campaigns
                    </div>
                    <div className="text-[11px] text-stone-500">
                      Pick a language &amp; campaign, then click &ldquo;AI Draft&rdquo;
                      next to any customer.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={aiWaLang}
                    onChange={(e) =>
                      setAiWaLang(e.target.value as "manglish" | "bm" | "en")
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  >
                    <option value="manglish">Manglish</option>
                    <option value="bm">Bahasa Melayu</option>
                    <option value="en">English</option>
                  </select>
                  <select
                    value={aiWaCampaign}
                    onChange={(e) =>
                      setAiWaCampaign(
                        e.target.value as "inactive" | "payday" | "raya" | "weekend"
                      )
                    }
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  >
                    <option value="inactive">1-Month Inactive</option>
                    <option value="payday">Payday Cut</option>
                    <option value="raya">Raya / Festive Promo</option>
                    <option value="weekend">Weekend Fresh Cut</option>
                  </select>
                </div>
              </div>

              {aiWaCustomer && (
                <div className="mt-4 space-y-2.5 border-t border-stone-200 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-800">
                      Draft for {aiWaCustomer.name} ({aiWaCustomer.phone})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAiWaCustomer(null)}
                      className="text-stone-400 hover:text-stone-700"
                    >
                      Close
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={aiWaDraft}
                    onChange={(e) => setAiWaDraft(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 p-2.5 text-xs text-stone-900 focus:border-[#113C2D] focus:bg-white focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={`https://wa.me/${
                        aiWaCustomer.phone.replace(/[^0-9]/g, "").startsWith("0")
                          ? `60${aiWaCustomer.phone.replace(/[^0-9]/g, "").slice(1)}`
                          : aiWaCustomer.phone.replace(/[^0-9]/g, "")
                      }?text=${encodeURIComponent(aiWaDraft)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Send via WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(aiWaDraft);
                        showToast("Message copied");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </button>
                  </div>
                </div>
              )}
            </div>

            {customers.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
                No customer records yet. Numbers are saved automatically when
                customers check in.
              </div>
            ) : (
              <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                {customers.map((c) => {
                  const digits = c.phone.replace(/[^0-9]/g, "");
                  const waPhone = digits.startsWith("0")
                    ? `60${digits.slice(1)}`
                    : digits;
                  const waText = encodeURIComponent(
                    `Hi ${c.name}, we didn't see you for a month at ${settings.shopName} — for sure your hair is getting long enough! Reply here to pre-book.`
                  );
                  return (
                    <div
                      key={c.id}
                      className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-stone-900">
                            {c.name}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                              c.marketingOptIn
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-stone-200 bg-stone-50 text-stone-500"
                            }`}
                          >
                            {c.marketingOptIn ? "Promo Opt-In" : "Alerts Only"}
                          </span>
                          {c.noShowCount > 0 && (
                            <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[10px] font-medium text-rose-700">
                              {c.noShowCount} No-Show
                            </span>
                          )}
                          {settings.loyaltyEnabled && (
                            <span
                              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                (c.loyaltyStamps ?? 0) >=
                                settings.loyaltyStampsRequired
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                                  : "border-stone-200 bg-stone-50 text-stone-700"
                              }`}
                            >
                              <Award className="h-2.5 w-2.5" />
                              {c.loyaltyStamps ?? 0}/
                              {settings.loyaltyStampsRequired} stamps
                              {(c.loyaltyStamps ?? 0) >=
                                settings.loyaltyStampsRequired &&
                                " • Reward Ready"}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-stone-500">
                          {c.phone} • {c.visitsCount} completed cut(s) •{" "}
                          {settings.currency} {c.totalSpent.toFixed(2)} spent
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={aiWaLoading}
                          onClick={async () => {
                            setAiWaLoading(true);
                            setAiWaCustomer({
                              id: c.id,
                              name: c.name,
                              phone: c.phone,
                            });
                            try {
                              const res = await fetch("/api/ai/whatsapp-draft", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  slug,
                                  customerName: c.name,
                                  shopName: settings.shopName,
                                  language: aiWaLang,
                                  campaign: aiWaCampaign,
                                }),
                              });
                              const data = await res.json();
                              if (res.ok && data.message) {
                                setAiWaDraft(data.message);
                              }
                            } finally {
                              setAiWaLoading(false);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-[#113C2D]" />
                          AI Draft
                        </button>
                        <a
                          href={`https://wa.me/${waPhone}?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Automated WhatsApp / SMS Notification Log (
                {(notifications ?? []).length})
              </h3>
              {(notifications ?? []).length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500">
                  No automated notifications triggered yet. Complete a cut or
                  run the monthly reminder above.
                </div>
              ) : (
                <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                  {(notifications ?? []).map((n) => (
                    <div key={n.id} className="p-3.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-stone-900">
                          {n.customerName}{" "}
                          <span className="font-mono font-normal text-stone-500">
                            ({n.customerPhone})
                          </span>
                        </span>
                        <span className="rounded border border-stone-200 bg-stone-50 px-2 py-0.5 font-mono text-[10px] uppercase text-stone-500">
                          {n.eventType} • {n.channel}
                        </span>
                      </div>
                      <p className="mt-1 text-stone-600">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "reports" && !ownerUnlocked && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Owner Access Required
                </h2>
                <p className="text-xs text-stone-500">
                  Only the shop owner can view monthly sales and barber revenue
                  rankings.
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockOwner} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                required
                value={ownerPinGateInput}
                onChange={(e) => setOwnerPinGateInput(e.target.value)}
                placeholder={
                  slug === "crown-blade"
                    ? "Owner PIN (demo: 0000)"
                    : "Enter Owner PIN"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-base tracking-[0.25em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {ownerPinError && (
                <div className="text-center text-xs text-rose-600">
                  {ownerPinError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingOwnerPin}
                className="w-full rounded-lg bg-[#113C2D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifyingOwnerPin ? "Verifying..." : "Unlock Owner Reports"}
              </button>
            </form>
          </div>
        )}

        {tab === "reports" && ownerUnlocked && !hasProFeatures(settings.plan, settings.trialEndsAt) && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 text-center shadow-xs">
            <h2 className="text-sm font-semibold text-stone-900">
              Top Barbers &amp; Commission Reports Require Pro
            </h2>
            <p className="mt-2 text-xs text-stone-500">
              Upgrade from Starter to Pro to unlock monthly sales, #1/#2/#3 top
              barber rankings, and CSV/PDF commission exports.
            </p>
            <Link
              href={`/${slug}/billing`}
              className="mt-4 inline-flex rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
            >
              Upgrade to Pro
            </Link>
          </div>
        )}

        {tab === "reports" && ownerUnlocked && hasProFeatures(settings.plan, settings.trialEndsAt) && (() => {
          const sortedBarbers = [...barberStats].sort((a, b) => {
            if (rankingPeriod === "today") {
              return b.todayRevenue - a.todayRevenue || b.todayCuts - a.todayCuts;
            }
            if (rankingPeriod === "all") {
              return b.allTimeRevenue - a.allTimeRevenue || b.allTimeCuts - a.allTimeCuts;
            }
            return b.monthRevenue - a.monthRevenue || b.monthCuts - a.monthCuts;
          });
          const topRev = Math.max(
            1,
            ...sortedBarbers.map((b) =>
              rankingPeriod === "today"
                ? b.todayRevenue
                : rankingPeriod === "all"
                  ? b.allTimeRevenue
                  : b.monthRevenue
            )
          );
          const rankLabel = (idx: number) => {
            if (idx === 0) return "#1 Top Barber";
            if (idx === 1) return "#2 Second Barber";
            if (idx === 2) return "#3 Third Barber";
            return `#${idx + 1}`;
          };

          const commPct = Math.min(100, Math.max(0, Number(commissionRate) || 0));

          const handleExportCsv = () => {
            const rows: string[][] = [
              [
                "Rank",
                "Barber",
                "Specialty",
                "Period",
                "Cuts",
                `Cash (${settings.currency})`,
                `DuitNow QR (${settings.currency})`,
                `Gross Revenue (${settings.currency})`,
                "Commission %",
                `Barber Commission (${settings.currency})`,
                `Shop Net (${settings.currency})`,
              ],
            ];
            sortedBarbers.forEach((b, idx) => {
              const rev =
                rankingPeriod === "today"
                  ? b.todayRevenue
                  : rankingPeriod === "all"
                    ? b.allTimeRevenue
                    : b.monthRevenue;
              const cuts =
                rankingPeriod === "today"
                  ? b.todayCuts
                  : rankingPeriod === "all"
                    ? b.allTimeCuts
                    : b.monthCuts;
              const cash =
                rankingPeriod === "today"
                  ? b.todayCashRevenue
                  : b.monthCashRevenue;
              const qr =
                rankingPeriod === "today"
                  ? b.todayQrRevenue
                  : b.monthQrRevenue;
              const comm = (rev * commPct) / 100;
              const net = rev - comm;
              rows.push([
                rankLabel(idx),
                b.barberName,
                b.specialty,
                rankingPeriod,
                String(cuts),
                cash.toFixed(2),
                qr.toFixed(2),
                rev.toFixed(2),
                `${commPct}%`,
                comm.toFixed(2),
                net.toFixed(2),
              ]);
            });
            rows.push([]);
            rows.push([
              "SUMMARY",
              settings.shopName,
              "",
              "today",
              String(todayPaidCount),
              todayCashRevenue.toFixed(2),
              todayQrRevenue.toFixed(2),
              todayRevenue.toFixed(2),
              "",
              "",
              "",
            ]);
            rows.push([
              "SUMMARY",
              settings.shopName,
              "",
              "month",
              String(monthPaidCount),
              monthCashRevenue.toFixed(2),
              monthQrRevenue.toFixed(2),
              monthRevenue.toFixed(2),
              "",
              "",
              "",
            ]);
            const csv = rows
              .map((r) =>
                r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
              )
              .join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `barbers-${slug}-${rankingPeriod}-sales.csv`;
            a.click();
            URL.revokeObjectURL(url);
            showToast("CSV sales & commission report exported");
          };

          const handlePrintPdf = () => {
            const win = window.open("", "_blank", "width=900,height=700");
            if (!win) return;
            const tableRows = sortedBarbers
              .map((b, idx) => {
                const rev =
                  rankingPeriod === "today"
                    ? b.todayRevenue
                    : rankingPeriod === "all"
                      ? b.allTimeRevenue
                      : b.monthRevenue;
                const cuts =
                  rankingPeriod === "today"
                    ? b.todayCuts
                    : rankingPeriod === "all"
                      ? b.allTimeCuts
                      : b.monthCuts;
                const cash =
                  rankingPeriod === "today"
                    ? b.todayCashRevenue
                    : b.monthCashRevenue;
                const qr =
                  rankingPeriod === "today"
                    ? b.todayQrRevenue
                    : b.monthQrRevenue;
                const comm = (rev * commPct) / 100;
                const net = rev - comm;
                return `<tr>
                  <td>${rankLabel(idx)}</td>
                  <td><strong>${b.barberName}</strong><br/><small>${b.specialty}</small></td>
                  <td>${cuts}</td>
                  <td>${settings.currency} ${cash.toFixed(2)}</td>
                  <td>${settings.currency} ${qr.toFixed(2)}</td>
                  <td><strong>${settings.currency} ${rev.toFixed(2)}</strong></td>
                  <td>${settings.currency} ${comm.toFixed(2)} (${commPct}%)</td>
                  <td>${settings.currency} ${net.toFixed(2)}</td>
                </tr>`;
              })
              .join("");

            win.document.write(`<!doctype html><html><head><title>${settings.shopName} Sales & Commission Report</title>
              <style>
                body{font-family:system-ui,-apple-system,sans-serif;padding:32px;color:#1c1917}
                h1{margin:0 0 4px;font-size:20px;color:#113C2D}
                p{margin:0 0 20px;font-size:12px;color:#57534e}
                .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px}
                .card{border:1px solid #e7e5e4;border-radius:8px;padding:12px}
                .label{font-size:11px;text-transform:uppercase;color:#78716c}
                .val{font-size:20px;font-weight:700;color:#113C2D;margin-top:4px}
                table{width:100%;border-collapse:collapse;font-size:12px}
                th,td{border-bottom:1px solid #e7e5e4;padding:8px 6px;text-align:left}
                th{font-size:11px;text-transform:uppercase;color:#57534e;background:#f7f6f2}
              </style></head><body>
              <h1>${settings.shopName} — Sales &amp; Barber Commission Report</h1>
              <p>SSM: ${settings.ssmName} (${settings.ssmNumber}) • Period: ${rankingPeriod.toUpperCase()} • Generated: ${new Date().toLocaleString("en-MY")}</p>
              <div class="grid">
                <div class="card"><div class="label">Today&apos;s Sales (${todayPaidCount} cuts)</div><div class="val">${settings.currency} ${todayRevenue.toFixed(2)}</div><div>Cash: ${settings.currency} ${todayCashRevenue.toFixed(2)} • QR: ${settings.currency} ${todayQrRevenue.toFixed(2)}</div></div>
                <div class="card"><div class="label">This Month&apos;s Sales (${monthPaidCount} cuts)</div><div class="val">${settings.currency} ${monthRevenue.toFixed(2)}</div><div>Cash: ${settings.currency} ${monthCashRevenue.toFixed(2)} • QR: ${settings.currency} ${monthQrRevenue.toFixed(2)}</div></div>
              </div>
              <table><thead><tr><th>Rank</th><th>Barber</th><th>Cuts</th><th>Cash</th><th>DuitNow QR</th><th>Gross</th><th>Commission</th><th>Shop Net</th></tr></thead><tbody>${tableRows}</tbody></table>
              <script>window.onload=()=>{window.print();}</script></body></html>`);
            win.document.close();
          };

          return (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Daily &amp; Monthly Sales &amp; Commission Report
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-700">
                    <span>Commission %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={commissionRate}
                      onChange={(e) => setCommissionRate(e.target.value)}
                      className="w-12 rounded border border-stone-300 px-1.5 py-0.5 text-center font-mono text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintPdf}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sessionStorage.removeItem(`barbers_owner_${slug}`);
                      setOwnerUnlocked(false);
                    }}
                    className="ml-1 text-xs font-medium text-stone-500 hover:text-stone-900"
                  >
                    Lock Owner
                  </button>
                </div>
              </div>

              {settings.plan === "enterprise" &&
                (state.branches ?? []).length > 1 && (() => {
                  const allBranches = state.branches ?? [];
                  const totalToday = allBranches.reduce(
                    (s, b) => s + b.todayRevenue,
                    0
                  );
                  const totalTodayCuts = allBranches.reduce(
                    (s, b) => s + b.todayPaidCount,
                    0
                  );
                  const totalMonth = allBranches.reduce(
                    (s, b) => s + b.monthRevenue,
                    0
                  );
                  const totalMonthCuts = allBranches.reduce(
                    (s, b) => s + b.monthPaidCount,
                    0
                  );
                  return (
                    <div className="rounded-xl border border-[#113C2D]/20 bg-white p-5 shadow-xs">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                            <Building2 className="h-3.5 w-3.5" />
                            Enterprise Combined Revenue ({allBranches.length}{" "}
                            Branches)
                          </div>
                          <p className="mt-0.5 text-xs text-stone-500">
                            Grand total across all branches under SSM{" "}
                            {settings.ssmNumber || "—"}.
                          </p>
                        </div>
                        <div className="flex gap-4 text-right font-mono text-xs tabular-nums">
                          <div>
                            <div className="text-[10px] uppercase text-stone-500">
                              All Today
                            </div>
                            <div className="text-sm font-bold text-[#113C2D]">
                              {settings.currency} {totalToday.toFixed(2)} (
                              {totalTodayCuts})
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-stone-500">
                              All Month
                            </div>
                            <div className="text-sm font-bold text-[#113C2D]">
                              {settings.currency} {totalMonth.toFixed(2)} (
                              {totalMonthCuts})
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="mt-4 overflow-x-auto border-t border-stone-100 pt-3">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                              <th className="pb-2">Branch</th>
                              <th className="pb-2">Today</th>
                              <th className="pb-2">This Month</th>
                              <th className="pb-2">Queued</th>
                              <th className="pb-2 text-right">Open</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {allBranches.map((b) => (
                              <tr key={b.slug}>
                                <td className="py-2 font-medium text-stone-900">
                                  {b.shopName}
                                  {b.slug === slug && (
                                    <span className="ml-1.5 rounded bg-[#113C2D]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#113C2D]">
                                      Current
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 font-mono tabular-nums text-stone-700">
                                  {settings.currency}{" "}
                                  {b.todayRevenue.toFixed(2)}
                                </td>
                                <td className="py-2 font-mono tabular-nums font-semibold text-stone-900">
                                  {settings.currency}{" "}
                                  {b.monthRevenue.toFixed(2)}
                                </td>
                                <td className="py-2 tabular-nums text-stone-600">
                                  {b.queueCount}
                                </td>
                                <td className="py-2 text-right">
                                  <Link
                                    href={`/${b.slug}/admin`}
                                    className="font-semibold text-[#113C2D] hover:underline"
                                  >
                                    Console →
                                  </Link>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })()}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      Today&apos;s Sales (Daily)
                    </span>
                    <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-medium text-stone-700">
                      {todayPaidCount} Paid Cuts
                    </span>
                  </div>
                  <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#113C2D]">
                    {settings.currency} {todayRevenue.toFixed(2)}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-100 pt-3 text-xs">
                    <div>
                      <div className="text-stone-500">Cash</div>
                      <div className="mt-0.5 font-mono font-semibold text-emerald-700">
                        {settings.currency} {todayCashRevenue.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-stone-500">DuitNow QR</div>
                      <div className="mt-0.5 font-mono font-semibold text-stone-900">
                        {settings.currency} {todayQrRevenue.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      This Month&apos;s Sales (Monthly)
                    </span>
                    <span className="rounded-full bg-[#113C2D]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#113C2D]">
                      {monthPaidCount} Paid Cuts
                    </span>
                  </div>
                  <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-[#113C2D]">
                    {settings.currency} {monthRevenue.toFixed(2)}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-stone-100 pt-3 text-xs">
                    <div>
                      <div className="text-stone-500">Cash</div>
                      <div className="mt-0.5 font-mono font-semibold text-emerald-700">
                        {settings.currency} {monthCashRevenue.toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-stone-500">DuitNow QR</div>
                      <div className="mt-0.5 font-mono font-semibold text-stone-900">
                        {settings.currency} {monthQrRevenue.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Daily Owner Summary
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-stone-900">
                      After-Hours Closing Report (WhatsApp / Email)
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      One-paragraph executive recap covering sales, Cash vs QR
                      split, top barber, repeat vs new customers, and no-shows.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setSummaryLang("en")}
                        className={`rounded-md px-2.5 py-1 transition ${
                          summaryLang === "en"
                            ? "bg-[#113C2D] text-white"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => setSummaryLang("bm")}
                        className={`rounded-md px-2.5 py-1 transition ${
                          summaryLang === "bm"
                            ? "bg-[#113C2D] text-white"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        BM
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={summaryLoading}
                      onClick={() => void handleGenerateDailySummary(false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {summaryLoading ? "Generating..." : "Generate Summary"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-medium text-stone-900">
                      Auto-Email After Closing Time ({settings.openHours})
                    </div>
                    <p className="text-[11px] text-stone-500">
                      Automatically emails this closing summary to{" "}
                      {settings.email || "your owner email"} once per day after
                      closing.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.dailySummaryEnabled}
                    onClick={() =>
                      void handleToggleDailySummary(!settings.dailySummaryEnabled)
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      settings.dailySummaryEnabled
                        ? "bg-[#113C2D]"
                        : "bg-stone-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        settings.dailySummaryEnabled
                          ? "translate-x-6"
                          : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>

                {summaryText && (
                  <div className="mt-4 space-y-3 rounded-xl border border-[#113C2D]/15 bg-[#F7F6F2] p-4">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-stone-500">
                      <span>
                        {summaryMetrics?.dateLabel ?? "Today"} • Closing Paragraph
                      </span>
                      <span>
                        {summarySource === "gemini"
                          ? "AI Generated"
                          : "Smart Summary"}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-800">
                      {summaryText}
                    </p>
                    {summaryMetrics && (
                      <div className="flex flex-wrap gap-2 text-[11px] text-stone-700">
                        <span className="rounded-md border border-stone-200 bg-white px-2 py-1 font-medium tabular-nums">
                          Sales: {summaryMetrics.currency}{" "}
                          {summaryMetrics.totalRevenue.toFixed(2)}
                        </span>
                        <span className="rounded-md border border-stone-200 bg-white px-2 py-1 font-medium tabular-nums">
                          Cash / QR: {summaryMetrics.currency}{" "}
                          {summaryMetrics.cashRevenue.toFixed(2)} /{" "}
                          {summaryMetrics.qrRevenue.toFixed(2)}
                        </span>
                        <span className="rounded-md border border-stone-200 bg-white px-2 py-1 font-medium">
                          Top: {summaryMetrics.topBarberName ?? "—"}
                        </span>
                        <span className="rounded-md border border-stone-200 bg-white px-2 py-1 font-medium tabular-nums">
                          Repeat {summaryMetrics.repeatCustomers} · New{" "}
                          {summaryMetrics.newCustomers} · No-show{" "}
                          {summaryMetrics.noShows}
                        </span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={`https://wa.me/${(() => {
                          const digits = (settings.phone || "").replace(
                            /[^0-9]/g,
                            ""
                          );
                          return digits.startsWith("0")
                            ? `60${digits.slice(1)}`
                            : digits;
                        })()}?text=${encodeURIComponent(summaryText)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send via WhatsApp
                      </a>
                      <button
                        type="button"
                        disabled={summaryEmailing}
                        onClick={() => void handleGenerateDailySummary(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-50"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#113C2D]" />
                        {summaryEmailing ? "Sending..." : "Email to Owner"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(summaryText);
                          showToast("Closing summary copied");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900">
                      Top Barbers &amp; Individual Revenue
                    </h3>
                    <p className="text-xs text-stone-500">
                      Ranked from #1 Top Barber, #2 Second Barber, and so on by
                      completed paid revenue.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setRankingPeriod("month")}
                      className={`rounded-md px-3 py-1 font-medium transition ${
                        rankingPeriod === "month"
                          ? "bg-[#113C2D] text-white"
                          : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setRankingPeriod("today")}
                      className={`rounded-md px-3 py-1 font-medium transition ${
                        rankingPeriod === "today"
                          ? "bg-[#113C2D] text-white"
                          : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => setRankingPeriod("all")}
                      className={`rounded-md px-3 py-1 font-medium transition ${
                        rankingPeriod === "all"
                          ? "bg-[#113C2D] text-white"
                          : "text-stone-600 hover:text-stone-900"
                      }`}
                    >
                      All Time
                    </button>
                  </div>
                </div>

                {sortedBarbers.length === 0 ? (
                  <div className="py-8 text-center text-xs text-stone-500">
                    No barbers configured yet.
                  </div>
                ) : (
                  <div className="divide-y divide-stone-200">
                    {sortedBarbers.map((b, idx) => {
                      const rev =
                        rankingPeriod === "today"
                          ? b.todayRevenue
                          : rankingPeriod === "all"
                            ? b.allTimeRevenue
                            : b.monthRevenue;
                      const cuts =
                        rankingPeriod === "today"
                          ? b.todayCuts
                          : rankingPeriod === "all"
                            ? b.allTimeCuts
                            : b.monthCuts;
                      const cash =
                        rankingPeriod === "today"
                          ? b.todayCashRevenue
                          : b.monthCashRevenue;
                      const qr =
                        rankingPeriod === "today"
                          ? b.todayQrRevenue
                          : b.monthQrRevenue;
                      const pct = Math.min(100, Math.round((rev / topRev) * 100));

                      return (
                        <div key={b.barberId} className="py-4 first:pt-1 last:pb-1">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-3">
                              <span
                                className={`inline-flex items-center justify-center rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                                  idx === 0
                                    ? "bg-amber-100 text-amber-800"
                                    : idx === 1
                                      ? "bg-stone-200 text-stone-800"
                                      : idx === 2
                                        ? "bg-orange-100 text-orange-800"
                                        : "bg-stone-100 text-stone-600"
                                }`}
                              >
                                {rankLabel(idx)}
                              </span>
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-700">
                                {b.avatarUrl ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={b.avatarUrl}
                                    alt={b.barberName}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  b.barberName.slice(0, 2).toUpperCase()
                                )}
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-stone-900">
                                  {b.barberName}
                                </div>
                                <div className="text-xs text-stone-500">
                                  {b.specialty} • {cuts} cut(s)
                                  {rankingPeriod !== "all" && (
                                    <span className="ml-1.5 text-stone-400">
                                      (Cash {settings.currency} {cash.toFixed(0)} • QR{" "}
                                      {settings.currency} {qr.toFixed(0)})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="text-left sm:text-right">
                              <div className="font-mono text-lg font-bold tabular-nums text-[#113C2D]">
                                {settings.currency} {rev.toFixed(2)}
                              </div>
                              {(() => {
                                const barberCommPct = b.commissionPct ?? commPct;
                                const payout = (rev * barberCommPct) / 100;
                                const shopNet = rev - payout;
                                return (
                                  <div className="font-mono text-[11px] text-stone-500">
                                    Comm ({barberCommPct}%):{" "}
                                    <span className="font-semibold text-stone-800">
                                      {settings.currency} {payout.toFixed(2)}
                                    </span>{" "}
                                    • Shop Net: {settings.currency}{" "}
                                    {shopNet.toFixed(2)}
                                  </div>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                            <div
                              className="h-full rounded-full bg-[#113C2D] transition-all"
                              style={{ width: `${rev > 0 ? Math.max(4, pct) : 0}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {sortedBarbers.length > 0 && (() => {
                const getPeriodRev = (b: (typeof sortedBarbers)[number]) =>
                  rankingPeriod === "today"
                    ? b.todayRevenue
                    : rankingPeriod === "month"
                      ? b.monthRevenue
                      : b.allTimeRevenue;
                const totalGross = sortedBarbers.reduce(
                  (s, b) => s + getPeriodRev(b),
                  0
                );
                const totalCash = sortedBarbers.reduce(
                  (s, b) =>
                    s +
                    (rankingPeriod === "today"
                      ? b.todayCashRevenue
                      : b.monthCashRevenue),
                  0
                );
                const totalQr = sortedBarbers.reduce(
                  (s, b) =>
                    s +
                    (rankingPeriod === "today"
                      ? b.todayQrRevenue
                      : b.monthQrRevenue),
                  0
                );
                const totalBarberPayout = sortedBarbers.reduce((s, b) => {
                  const pctVal = b.commissionPct ?? commPct;
                  return s + (getPeriodRev(b) * pctVal) / 100;
                }, 0);
                const totalShopNet = Math.max(0, totalGross - totalBarberPayout);
                return (
                  <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-stone-900">
                          Commission Payout &amp; Shop Net Summary (
                          {rankingPeriod === "today"
                            ? "Today"
                            : rankingPeriod === "month"
                              ? "This Month"
                              : "All Time"}
                          )
                        </h3>
                        <p className="text-xs text-stone-500">
                          Calculated from each barber&apos;s individual commission % set in Barbers &amp; Shop.
                        </p>
                      </div>
                      {rankingPeriod !== "all" && (
                        <div className="font-mono text-xs text-stone-600">
                          Cash: {settings.currency} {totalCash.toFixed(2)} • DuitNow QR:{" "}
                          {settings.currency} {totalQr.toFixed(2)}
                        </div>
                      )}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3.5">
                        <div className="text-[11px] uppercase tracking-wider text-stone-500">
                          Gross Revenue
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-stone-900">
                          {settings.currency} {totalGross.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3.5">
                        <div className="text-[11px] uppercase tracking-wider text-amber-800">
                          Total Barber Payout
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-amber-900">
                          {settings.currency} {totalBarberPayout.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5">
                        <div className="text-[11px] uppercase tracking-wider text-emerald-800">
                          Shop Net Profit
                        </div>
                        <div className="mt-1 font-mono text-lg font-bold text-[#113C2D]">
                          {settings.currency} {totalShopNet.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {tab === "branches" && settings.plan === "enterprise" && !ownerUnlocked && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Owner Access Required
                </h2>
                <p className="text-xs text-stone-500">
                  Only the shop owner can manage Enterprise branches.
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockOwner} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                required
                value={ownerPinGateInput}
                onChange={(e) => setOwnerPinGateInput(e.target.value)}
                placeholder={
                  slug === "crown-blade"
                    ? "Enter Owner PIN (demo: 0000)"
                    : "Enter Owner PIN"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2 text-center font-mono text-base tracking-[0.25em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {ownerPinError && (
                <div className="text-center text-xs text-rose-600">
                  {ownerPinError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingOwnerPin}
                className="w-full rounded-lg bg-[#113C2D] py-2 text-xs font-semibold text-white hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifyingOwnerPin ? "Verifying..." : "Unlock Branches"}
              </button>
            </form>
          </div>
        )}

        {tab === "branches" && settings.plan === "enterprise" && ownerUnlocked && (() => {
          const allBranches =
            (state.branches ?? []).length > 0
              ? state.branches
              : [
                  {
                    id: settings.id,
                    slug: settings.slug,
                    shopName: settings.shopName,
                    address: settings.address,
                    openHours: settings.openHours,
                    barberCount: barbers.length,
                    queueCount: queue.length,
                    todayRevenue,
                    todayPaidCount,
                    monthRevenue,
                    monthPaidCount,
                  },
                ];
          const atLimit = allBranches.length >= 5;
          return (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                    <Building2 className="h-3.5 w-3.5" />
                    Enterprise Multi-Branch Hub
                  </div>
                  <h2 className="mt-1 text-base font-bold text-stone-900">
                    Branches Used: {allBranches.length} / 5
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">
                    All branches (up to 5 under SSM{" "}
                    <span className="font-mono font-semibold text-stone-700">
                      {settings.ssmNumber || "—"}
                    </span>
                    ) share your single RM 199/mo Enterprise subscription — no
                    extra charge per branch.
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                    atLimit
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {atLimit
                    ? "5 / 5 Maximum Reached"
                    : `${5 - allBranches.length} branch slot${5 - allBranches.length === 1 ? "" : "s"} left`}
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {allBranches.map((b) => (
                  <div
                    key={b.slug}
                    className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-xs ${
                      b.slug === slug
                        ? "border-[#113C2D]/40 ring-1 ring-[#113C2D]/10"
                        : "border-stone-200"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-stone-900">
                              {b.shopName}
                            </h3>
                            {b.slug === slug && (
                              <span className="rounded bg-[#113C2D]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#113C2D]">
                                Current Branch
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-stone-500">
                            /{b.slug} • {b.openHours}
                          </div>
                        </div>
                        <div className="text-right text-[11px] tabular-nums text-stone-500">
                          <div>{b.barberCount} barbers</div>
                          <div>{b.queueCount} queued</div>
                        </div>
                      </div>
                      {b.address && (
                        <p className="mt-2 text-xs text-stone-600">
                          {b.address}
                        </p>
                      )}
                      <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-stone-100 bg-stone-50 p-3 text-xs">
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-stone-500">
                            Today
                          </div>
                          <div className="mt-0.5 font-mono font-bold tabular-nums text-stone-900">
                            {settings.currency} {b.todayRevenue.toFixed(2)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-stone-500">
                            This Month
                          </div>
                          <div className="mt-0.5 font-mono font-bold tabular-nums text-[#113C2D]">
                            {settings.currency} {b.monthRevenue.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
                      <Link
                        href={`/${b.slug}/admin`}
                        className="rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                      >
                        Open Console
                      </Link>
                      <Link
                        href={`/${b.slug}`}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        Check-In Page
                      </Link>
                      <Link
                        href={`/${b.slug}/display`}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                      >
                        TV Board
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
                <h3 className="text-sm font-semibold text-stone-900">
                  Add New Branch
                </h3>
                {atLimit ? (
                  <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                    Maximum 5 / 5 branches reached under SSM{" "}
                    {settings.ssmNumber}. Contact{" "}
                    <a
                      href="mailto:barbersinfosys@gmail.com"
                      className="font-semibold underline"
                    >
                      barbersinfosys@gmail.com
                    </a>{" "}
                    if you need additional locations.
                  </p>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setBranchSaving(true);
                      setError(null);
                      try {
                        const res = await fetch(`/api/s/${slug}/branches`, {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            shopName: branchName.trim(),
                            slug: branchSlug.trim(),
                            address: branchAddress.trim(),
                            phone: branchPhone.trim() || undefined,
                            openTime: branchOpenTime,
                            closeTime: branchCloseTime,
                            barberNames: branchBarbers
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }),
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setError(data.error ?? "Failed to create branch.");
                          return;
                        }
                        if (data.state) applyState(data.state);
                        else await refresh();
                        showToast(
                          `Branch created! Live at /${data.branch?.slug ?? branchSlug}`
                        );
                        setBranchName("");
                        setBranchSlug("");
                        setBranchSlugTouched(false);
                        setBranchAddress("");
                        setBranchPhone("");
                        setBranchBarbers("Aiman, Hakim");
                      } catch {
                        setError("Network error while creating branch.");
                      } finally {
                        setBranchSaving(false);
                      }
                    }}
                    className="mt-4 space-y-4"
                  >
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-stone-700">
                          Branch Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={branchName}
                          onChange={(e) => {
                            setBranchName(e.target.value);
                            if (!branchSlugTouched) {
                              setBranchSlug(
                                e.target.value
                                  .toLowerCase()
                                  .trim()
                                  .replace(/[^a-z0-9]+/g, "-")
                                  .replace(/^-|-$/g, "")
                              );
                            }
                          }}
                          placeholder="e.g. Crown & Blade Bangsar"
                          className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-stone-700">
                          Branch Booking Link *
                        </label>
                        <div className="flex h-11 items-center rounded-lg border border-stone-300 bg-white px-3.5 focus-within:border-[#113C2D]">
                          <span className="shrink-0 font-mono text-xs text-stone-400">
                            barbers.com.my/
                          </span>
                          <input
                            type="text"
                            required
                            value={branchSlug}
                            onChange={(e) => {
                              setBranchSlugTouched(true);
                              setBranchSlug(e.target.value);
                            }}
                            placeholder="crown-blade-bangsar"
                            className="ml-1 h-full w-full bg-transparent font-mono text-sm text-stone-900 placeholder-stone-400 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone-700">
                        Branch Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={branchAddress}
                        onChange={(e) => setBranchAddress(e.target.value)}
                        placeholder="e.g. No. 22, Jalan Telawi, Bangsar, 59100 KL"
                        className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-stone-700">
                          Branch Phone (Optional)
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          value={branchPhone}
                          onChange={(e) =>
                            setBranchPhone(e.target.value.replace(/[^0-9]/g, ""))
                          }
                          placeholder={settings.phone || "0123456789"}
                          className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 font-mono text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-stone-700">
                          Open Time
                        </label>
                        <input
                          type="time"
                          value={branchOpenTime}
                          onChange={(e) => setBranchOpenTime(e.target.value)}
                          className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-medium text-stone-700">
                          Close Time
                        </label>
                        <input
                          type="time"
                          value={branchCloseTime}
                          onChange={(e) => setBranchCloseTime(e.target.value)}
                          className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone-700">
                        Initial Barbers (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={branchBarbers}
                        onChange={(e) => setBranchBarbers(e.target.value)}
                        placeholder="e.g. Aiman, Hakim"
                        className="h-11 w-full rounded-lg border border-stone-300 bg-white px-3.5 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={branchSaving}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#113C2D] px-5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                    >
                      <Plus className="h-4 w-4" />
                      {branchSaving ? "Creating Branch..." : "Add Branch"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })()}

        {tab === "barbers" && !ownerUnlocked && (
          <div className="mx-auto max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#113C2D] text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900">
                  Owner Access Required
                </h2>
                <p className="text-xs text-stone-500">
                  Only the shop owner can toggle/remove staff or edit shop
                  settings.
                </p>
              </div>
            </div>
            <form onSubmit={handleUnlockOwner} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                required
                value={ownerPinGateInput}
                onChange={(e) => setOwnerPinGateInput(e.target.value)}
                placeholder={
                  slug === "crown-blade"
                    ? "Owner PIN (demo: 0000)"
                    : "Enter Owner PIN"
                }
                className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-center font-mono text-base tracking-[0.25em] text-stone-900 focus:border-[#113C2D] focus:outline-none"
              />
              {ownerPinError && (
                <div className="text-center text-xs text-rose-600">
                  {ownerPinError}
                </div>
              )}
              <button
                type="submit"
                disabled={verifyingOwnerPin}
                className="w-full rounded-lg bg-[#113C2D] py-2.5 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
              >
                {verifyingOwnerPin ? "Verifying..." : "Unlock Owner Controls"}
              </button>
            </form>
          </div>
        )}

        {tab === "barbers" && ownerUnlocked && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Barbers (Owner Control)
                  {settings.plan === "starter" && (
                    <span className="ml-2 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[10px] text-stone-600">
                      {barbers.length} / {getMaxBarbers(settings.plan)}
                    </span>
                  )}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem(`barbers_owner_${slug}`);
                    setOwnerUnlocked(false);
                  }}
                  className="text-xs font-medium text-stone-500 hover:text-stone-900"
                >
                  Lock Owner
                </button>
              </div>
              <div className="divide-y divide-stone-200 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xs">
                {barbers.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between p-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-700">
                        {b.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={b.avatarUrl}
                            alt={b.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          b.name.slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-stone-900">
                          {b.name}
                        </div>
                        <div className="text-xs text-stone-500">
                          {b.specialty}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-[11px] text-stone-600">
                        <span>Comm</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          defaultValue={b.commissionPct ?? 50}
                          onBlur={(e) => {
                            const nextVal = Number(e.target.value);
                            if (
                              Number.isFinite(nextVal) &&
                              nextVal !== (b.commissionPct ?? 50)
                            ) {
                              void handleUpdateBarberCommission(b, nextVal);
                            }
                          }}
                          className="w-11 bg-transparent text-right font-mono font-semibold text-stone-900 focus:outline-none"
                          aria-label={`Commission percentage for ${b.name}`}
                        />
                        <span>%</span>
                      </label>
                      <label
                        className="cursor-pointer rounded-lg border border-stone-200 bg-stone-50 p-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                        title={`Upload photo for ${b.name}`}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            handleBarberPhotoUpload(file, (dataUrl) => {
                              void handleUpdateBarberAvatar(b, dataUrl);
                            });
                            e.currentTarget.value = "";
                          }}
                        />
                      </label>
                      <select
                        value={
                          b.dutyStatus ?? (b.isOnDuty ? "available" : "on_leave")
                        }
                        onChange={(e) =>
                          void handleSetBarberStatus(
                            b,
                            e.target.value as BarberDutyStatus
                          )
                        }
                        aria-label={`Status for ${b.name}`}
                        className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 focus:border-[#113C2D] focus:outline-none"
                      >
                        <option value="available">Available</option>
                        <option value="busy">Busy</option>
                        <option value="break">On Break</option>
                        <option value="on_leave">On Leave</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleDeleteBarber(b.id, b.name)}
                        className="rounded-lg border border-stone-200 p-1.5 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title={`Remove ${b.name}`}
                        aria-label={`Remove ${b.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {barbers.length >= getMaxBarbers(settings.plan) ? (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-xs">
                  <div className="text-sm font-semibold text-amber-950">
                    Starter Plan Limit Reached ({barbers.length} /{" "}
                    {getMaxBarbers(settings.plan)} Barbers)
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">
                    Your Starter plan supports up to 3 barbers. Upgrade to Pro
                    for unlimited barbers, TV Queue Board, Pre-Booking, AI
                    tools, and Top Barber Commission Reports.
                  </p>
                  <Link
                    href={`/${slug}/billing?upgrade=pro`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                  >
                    Upgrade to Pro
                  </Link>
                </div>
              ) : (
                <form
                  onSubmit={handleAddBarber}
                  className="space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-xs"
                >
                <div className="text-xs font-semibold text-stone-900">
                  Add Barber
                </div>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Barber name"
                    value={newBarberName}
                    onChange={(e) => setNewBarberName(e.target.value)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Specialty"
                    value={newBarberSpecialty}
                    onChange={(e) => setNewBarberSpecialty(e.target.value)}
                    className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                  <label className="flex items-center justify-between rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-600">
                    <span>Commission %</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={newBarberCommissionPct}
                      onChange={(e) => setNewBarberCommissionPct(e.target.value)}
                      className="w-14 text-right font-mono font-semibold text-stone-900 focus:outline-none"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-stone-100 text-xs font-semibold text-stone-500">
                    {newBarberAvatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={newBarberAvatarUrl}
                        alt="New barber preview"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                  </div>
                  <label className="cursor-pointer rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100">
                    {newBarberAvatarUrl ? "Change Photo" : "Upload Profile Photo (Optional)"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleBarberPhotoUpload(e.target.files?.[0], setNewBarberAvatarUrl);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                  {newBarberAvatarUrl && (
                    <button
                      type="button"
                      onClick={() => setNewBarberAvatarUrl("")}
                      className="text-xs text-stone-500 hover:text-rose-600"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add Barber
                </button>
              </form>
              )}
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                  Shop Configuration
                </h2>
                <div className="flex items-center gap-3">
                  {(settings.plan === "trial" ||
                    settings.plan === "starter") && (
                    <Link
                      href={`/${slug}/billing?upgrade=pro`}
                      className="rounded-md bg-[#113C2D] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0C2C21]"
                    >
                      Upgrade Plan
                    </Link>
                  )}
                  <Link
                    href={`/${slug}/billing`}
                    className="text-xs font-semibold text-[#113C2D] hover:underline"
                  >
                    Billing &amp; Plan ({settings.plan.toUpperCase()} •{" "}
                    {settings.subscriptionStatus})
                  </Link>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-stone-600">
                  Barbershop Name
                </label>
                <input
                  type="text"
                  value={shopNameInput ?? settings.shopName}
                  onChange={(e) => setShopNameInput(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    Default Cut (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={defaultDurInput ?? String(settings.defaultDurationMin)}
                    onChange={(e) => setDefaultDurInput(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    Open Time
                  </label>
                  <input
                    type="time"
                    value={openTimeInput ?? settings.openTime}
                    onChange={(e) => setOpenTimeInput(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    Close Time
                  </label>
                  <input
                    type="time"
                    value={closeTimeInput ?? settings.closeTime}
                    onChange={(e) => setCloseTimeInput(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    No-Show Grace (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    value={gracePeriodInput ?? String(settings.gracePeriodMin)}
                    onChange={(e) => setGracePeriodInput(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    Staff PIN
                  </label>
                  <input
                    type="password"
                    value={adminPinInput ?? ""}
                    onChange={(e) => setAdminPinInput(e.target.value)}
                    placeholder="New Staff PIN"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-stone-600">
                    Owner PIN
                  </label>
                  <input
                    type="password"
                    value={ownerPinInput ?? ""}
                    onChange={(e) => setOwnerPinInput(e.target.value)}
                    placeholder="New Owner PIN"
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-mono text-sm text-stone-900 focus:border-[#113C2D] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-stone-600">
                  Shop DuitNow QR (Direct Customer Payment)
                </label>
                <div className="flex items-center gap-3">
                  {(duitnowQrInput ?? settings.duitnowQrUrl) && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={duitnowQrInput ?? settings.duitnowQrUrl}
                      alt="DuitNow QR"
                      className="h-14 w-14 rounded-lg border border-stone-200 bg-white object-contain p-1"
                    />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleDuitnowUpload}
                    className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-700"
                  />
                </div>
              </div>

              {hasProFeatures(settings.plan, settings.trialEndsAt) && (
                <div className="space-y-3 rounded-lg border border-stone-200 bg-stone-50 p-3.5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-stone-900">
                        TV Queue Board Voice Call-Out
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-500">
                        Plays a ding-dong chime and calls out ticket number,
                        customer name, and chair twice (5 seconds apart) on the
                        TV Queue Board.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={
                        voiceCalloutInput ?? settings.voiceCalloutEnabled
                      }
                      onClick={() =>
                        setVoiceCalloutInput(
                          !(voiceCalloutInput ?? settings.voiceCalloutEnabled)
                        )
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                        (voiceCalloutInput ?? settings.voiceCalloutEnabled)
                          ? "bg-[#113C2D]"
                          : "bg-stone-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          (voiceCalloutInput ?? settings.voiceCalloutEnabled)
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>

                  {(voiceCalloutInput ?? settings.voiceCalloutEnabled) && (
                    <div className="flex flex-col gap-2.5 border-t border-stone-200/80 pt-3 sm:flex-row sm:items-end sm:justify-between">
                      <div className="flex-1">
                        <label className="mb-1 block text-[11px] font-medium text-stone-600">
                          Choose Calling Voice
                        </label>
                        {availableVoices.length > 0 ? (
                          <select
                            value={
                              voiceChoiceInput ??
                              settings.voiceCalloutVoice ??
                              availableVoices[0]?.name ??
                              ""
                            }
                            onChange={(e) => {
                              const nextName = e.target.value;
                              setVoiceChoiceInput(nextName);
                              try {
                                window.localStorage.setItem(
                                  TV_VOICE_STORAGE_KEY,
                                  nextName
                                );
                              } catch {
                                // Ignore storage errors
                              }
                            }}
                            aria-label="Choose calling voice"
                            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-800 focus:border-[#113C2D] focus:outline-none"
                          >
                            {availableVoices.map((v) => (
                              <option key={v.voiceURI} value={v.name}>
                                {formatVoiceLabel(v)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <div className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-500">
                            Automatic natural browser voice
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleTestVoice}
                        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                          testingVoiceStep !== null
                            ? "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                            : "border-stone-300 bg-white text-stone-800 hover:border-[#113C2D]/40 hover:text-[#113C2D]"
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {testingVoiceStep === "call_1"
                          ? "Calling (1/2) — Stop"
                          : testingVoiceStep === "wait"
                            ? "Next call in 5s — Stop"
                            : testingVoiceStep === "call_2"
                              ? "Calling (2/2) — Stop"
                              : "Test Voice"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0C2C21]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Configuration
              </button>
            </form>

            {hasProFeatures(settings.plan, settings.trialEndsAt) && (
              <div className="lg:col-span-2 space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Smart Service Upsell (Owner Control)
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-stone-900">
                      Quick Add-On Suggestions on Customer Check-In
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      When turned ON, customers see smart add-on prompts like{" "}
                      <em>&ldquo;Add Hot Towel Beard Trim for +{settings.currency} 15?&rdquo;</em>{" "}
                      right after picking a service. When OFF, nothing is shown
                      to customers.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        settings.upsellEnabled
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-stone-200 bg-stone-100 text-stone-500"
                      }`}
                    >
                      {settings.upsellEnabled ? "ON — Visible" : "OFF — Hidden"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={settings.upsellEnabled}
                      onClick={() =>
                        void handleToggleUpsell(!settings.upsellEnabled)
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        settings.upsellEnabled ? "bg-[#113C2D]" : "bg-stone-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          settings.upsellEnabled
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {(state.upsells ?? []).length === 0 ? (
                  <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 sm:flex-row sm:items-center">
                    <div className="text-xs text-stone-600">
                      No upsell add-ons added yet. Add your own below or load 3
                      starter add-ons you can edit anytime.
                    </div>
                    <button
                      type="button"
                      disabled={upsellSaving}
                      onClick={() => void handleSeedStarterUpsells()}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#113C2D] transition hover:bg-stone-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add 3 Starter Add-Ons
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {(state.upsells ?? []).map((u: ServiceUpsell) => {
                      const isEditing = editingUpsellId === u.id;
                      if (isEditing) {
                        return (
                          <div
                            key={u.id}
                            className="space-y-3 rounded-xl border border-[#113C2D]/30 bg-stone-50 p-3.5"
                          >
                            <div className="grid gap-2.5 sm:grid-cols-4">
                              <input
                                type="text"
                                value={editUpsellName}
                                onChange={(e) => setEditUpsellName(e.target.value)}
                                placeholder="Add-on name"
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 sm:col-span-2"
                              />
                              <input
                                type="number"
                                min={0}
                                step={1}
                                value={editUpsellPrice}
                                onChange={(e) => setEditUpsellPrice(e.target.value)}
                                placeholder={`Price (${settings.currency})`}
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900"
                              />
                              <input
                                type="number"
                                min={0}
                                step={5}
                                value={editUpsellDuration}
                                onChange={(e) =>
                                  setEditUpsellDuration(e.target.value)
                                }
                                placeholder="Minutes"
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900"
                              />
                            </div>
                            <div className="grid gap-2.5 sm:grid-cols-3">
                              <select
                                value={editUpsellCategory}
                                onChange={(e) =>
                                  setEditUpsellCategory(e.target.value)
                                }
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900"
                              >
                                <option value="All">Show for: All Services</option>
                                <option value="Haircut">Show for: Haircut</option>
                                <option value="Beard">Show for: Beard</option>
                                <option value="Styling">Show for: Styling</option>
                                <option value="Wash">Show for: Wash</option>
                                <option value="Combo">Show for: Combo</option>
                              </select>
                              <input
                                type="text"
                                value={editUpsellPitch}
                                onChange={(e) => setEditUpsellPitch(e.target.value)}
                                placeholder="Short persuasive note (optional)"
                                className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 sm:col-span-2"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={upsellSaving}
                                onClick={async () => {
                                  const ok = await handleSaveUpsell({
                                    id: u.id,
                                    name: editUpsellName,
                                    pitch: editUpsellPitch,
                                    price: Number(editUpsellPrice) || 0,
                                    durationMin: Number(editUpsellDuration) || 0,
                                    triggerCategory: editUpsellCategory,
                                    isActive: u.isActive,
                                  });
                                  if (ok) setEditingUpsellId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#113C2D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0C2C21]"
                              >
                                <Save className="h-3 w-3" />
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUpsellId(null)}
                                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={u.id}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-stone-900">
                                {u.name}
                              </span>
                              <span className="rounded bg-[#113C2D]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#113C2D]">
                                +{settings.currency} {u.price}
                              </span>
                              <span className="text-[11px] tabular-nums text-stone-500">
                                +{u.durationMin}m
                              </span>
                              <span className="rounded border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] text-stone-600">
                                For: {u.triggerCategory}
                              </span>
                              {!u.isActive && (
                                <span className="rounded bg-stone-200 px-1.5 py-0.5 text-[10px] font-medium text-stone-600">
                                  Paused
                                </span>
                              )}
                            </div>
                            {u.pitch && (
                              <p className="mt-0.5 text-[11px] text-stone-500">
                                {u.pitch}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                void handleSaveUpsell({
                                  id: u.id,
                                  name: u.name,
                                  pitch: u.pitch,
                                  price: u.price,
                                  durationMin: u.durationMin,
                                  triggerCategory: u.triggerCategory,
                                  isActive: !u.isActive,
                                })
                              }
                              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                            >
                              {u.isActive ? "Hide" : "Show"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUpsellId(u.id);
                                setEditUpsellName(u.name);
                                setEditUpsellPrice(String(u.price));
                                setEditUpsellDuration(String(u.durationMin));
                                setEditUpsellCategory(u.triggerCategory || "All");
                                setEditUpsellPitch(u.pitch || "");
                              }}
                              className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete "${u.name}"?`)) {
                                  void handleDeleteUpsell(u.id);
                                }
                              }}
                              className="rounded-md border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                              title="Delete add-on"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2.5 border-t border-stone-100 pt-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Add New Upsell Add-On
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-4">
                    <input
                      type="text"
                      value={newUpsellName}
                      onChange={(e) => setNewUpsellName(e.target.value)}
                      placeholder="e.g. Hot Towel Beard Trim"
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={newUpsellPrice}
                      onChange={(e) => setNewUpsellPrice(e.target.value)}
                      placeholder={`Price (${settings.currency})`}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={newUpsellDuration}
                      onChange={(e) => setNewUpsellDuration(e.target.value)}
                      placeholder="Extra min"
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    />
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-4">
                    <select
                      value={newUpsellCategory}
                      onChange={(e) => setNewUpsellCategory(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 focus:border-[#113C2D] focus:outline-none"
                    >
                      <option value="All">For: All Services</option>
                      <option value="Haircut">For: Haircut</option>
                      <option value="Beard">For: Beard</option>
                      <option value="Styling">For: Styling</option>
                      <option value="Wash">For: Wash</option>
                      <option value="Combo">For: Combo</option>
                    </select>
                    <input
                      type="text"
                      value={newUpsellPitch}
                      onChange={(e) => setNewUpsellPitch(e.target.value)}
                      placeholder="Short note (optional, e.g. Includes steaming towel)"
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none sm:col-span-2"
                    />
                    <button
                      type="button"
                      disabled={upsellSaving || !newUpsellName.trim()}
                      onClick={async () => {
                        const ok = await handleSaveUpsell({
                          name: newUpsellName,
                          pitch: newUpsellPitch,
                          price: Number(newUpsellPrice) || 0,
                          durationMin: Number(newUpsellDuration) || 0,
                          triggerCategory: newUpsellCategory,
                          isActive: true,
                        });
                        if (ok) {
                          setNewUpsellName("");
                          setNewUpsellPitch("");
                          setNewUpsellPrice("15");
                          setNewUpsellDuration("10");
                          setNewUpsellCategory("All");
                        }
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Add-On
                    </button>
                  </div>
                </div>
              </div>
            )}

            {hasProFeatures(settings.plan, settings.trialEndsAt) && (
              <div className="lg:col-span-2 space-y-5 rounded-xl border border-stone-200 bg-white p-5 shadow-xs">
                <div className="flex flex-col justify-between gap-4 border-b border-stone-100 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                      <Award className="h-3.5 w-3.5" />
                      Digital Loyalty Stamp Card (Owner Control)
                    </div>
                    <h3 className="mt-1 text-sm font-semibold text-stone-900">
                      Automatic Stamps &amp; Rewards by Phone Number
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-500">
                      When turned ON, customers automatically see their stamp
                      card after entering their phone number on check-in — no
                      app or physical card needed. Stamps are added automatically
                      when cuts are paid.
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        Boolean(settings.loyaltyEnabled)
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-stone-200 bg-stone-100 text-stone-500"
                      }`}
                    >
                      {Boolean(settings.loyaltyEnabled) ? "ON — Active" : "OFF — Hidden"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(settings.loyaltyEnabled)}
                      onClick={() =>
                        void handleToggleLoyalty(!Boolean(settings.loyaltyEnabled))
                      }
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                        Boolean(settings.loyaltyEnabled) ? "bg-[#113C2D]" : "bg-stone-300"
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          Boolean(settings.loyaltyEnabled)
                            ? "translate-x-6"
                            : "translate-x-1"
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <form onSubmit={handleSaveLoyaltyOffer} className="space-y-4">
                  <div className="grid gap-3.5 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone-700">
                        Stamps Required
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={20}
                        value={
                          loyaltyStampsInput ??
                          String(settings.loyaltyStampsRequired ?? 5)
                        }
                        onChange={(e) => setLoyaltyStampsInput(e.target.value)}
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone-700">
                        Reward Offer Text
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={
                          loyaltyRewardLabelInput ??
                          settings.loyaltyRewardLabel ??
                          ""
                        }
                        onChange={(e) =>
                          setLoyaltyRewardLabelInput(e.target.value)
                        }
                        placeholder="e.g. RM 10 Off Your Next Cut"
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-stone-700">
                        Auto Discount ({settings.currency})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={
                          loyaltyDiscountInput ??
                          String(settings.loyaltyDiscountAmount ?? 10)
                        }
                        onChange={(e) =>
                          setLoyaltyDiscountInput(e.target.value)
                        }
                        className="h-10 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm tabular-nums text-stone-900 focus:border-[#113C2D] focus:outline-none"
                      />
                      <p className="mt-1 text-[10px] text-stone-500">
                        Set 0 for non-cash perks (e.g. Free Wash).
                      </p>
                    </div>
                  </div>

                  {/* Clean Customer Card Preview */}
                  <div className="rounded-xl border border-stone-200 bg-[#F7F6F2] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#113C2D]">
                          Customer Card Preview
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-stone-900">
                          Collect{" "}
                          {Math.min(
                            20,
                            Math.max(
                              2,
                              Number(
                                loyaltyStampsInput ??
                                  settings.loyaltyStampsRequired ??
                                  5
                              ) || 5
                            )
                          )}{" "}
                          cuts →{" "}
                          {(
                            loyaltyRewardLabelInput ??
                            settings.loyaltyRewardLabel ??
                            ""
                          ).trim() || "RM 10 Off Your Next Cut"}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from({
                          length: Math.min(
                            10,
                            Math.max(
                              2,
                              Number(
                                loyaltyStampsInput ??
                                  settings.loyaltyStampsRequired ??
                                  5
                              ) || 5
                            )
                          ),
                        }).map((_, idx) => (
                          <span
                            key={idx}
                            className={`flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold ${
                              idx < 3
                                ? "border-[#113C2D] bg-[#113C2D] text-white"
                                : "border-dashed border-stone-400 bg-white text-stone-400"
                            }`}
                          >
                            {idx < 3 ? "✓" : idx + 1}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loyaltySaving}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#113C2D] px-4 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {loyaltySaving ? "Saving..." : "Save Loyalty Offer"}
                  </button>
                </form>
              </div>
            )}

            {/* Barber Progress, Cutting Time & Attendance (Owner Control) */}
            {(() => {
              const progressList = state.barberProgress ?? [];
              const formatMins = (mins: number): string => {
                const safe = Math.max(0, Math.round(mins));
                if (safe >= 60) {
                  const h = Math.floor(safe / 60);
                  const m = safe % 60;
                  return m > 0 ? `${h}h ${m}m` : `${h}h`;
                }
                return `${safe}m`;
              };
              const barbersWithAvg = progressList.filter(
                (p) => p.avgCutMin !== null && p.timedCutsCount > 0
              );
              const shopAvgCutMin =
                barbersWithAvg.length > 0
                  ? Math.round(
                      barbersWithAvg.reduce(
                        (sum, p) => sum + (p.avgCutMin ?? 0),
                        0
                      ) / barbersWithAvg.length
                    )
                  : null;
              const totalBreaksTodayMin = progressList.reduce(
                (sum, p) => sum + p.todayBreakMin,
                0
              );
              const totalBreaksTodayCount = progressList.reduce(
                (sum, p) => sum + p.todayBreakCount,
                0
              );
              const totalBreaks30dMin = progressList.reduce(
                (sum, p) => sum + p.monthBreakMin,
                0
              );
              const totalLeave30dDays = progressList.reduce(
                (sum, p) => sum + p.monthLeaveDays,
                0
              );

              return (
                <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-xs lg:col-span-2">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-stone-200 pb-3.5">
                    <div>
                      <h2 className="text-sm font-semibold text-stone-900">
                        Barber Progress, Cutting Time &amp; Attendance (Owner Control)
                      </h2>
                      <p className="mt-0.5 text-xs text-stone-500">
                        Automatically tracks day-by-day cutting speed trends (improving vs getting slower), break durations, and leave days from real chair activity.
                      </p>
                    </div>
                  </div>

                  {/* Shop Summary Strip */}
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                        Shop Avg Cut / Person
                      </div>
                      <div className="mt-1 text-xl font-bold tabular-nums text-stone-900">
                        {shopAvgCutMin !== null ? `~${shopAvgCutMin}m` : "—"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        {barbersWithAvg.length > 0
                          ? `Across ${barbersWithAvg.length} barber(s)`
                          : "Logs start after first cut"}
                      </div>
                    </div>

                    <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                        Breaks Today
                      </div>
                      <div className="mt-1 text-xl font-bold tabular-nums text-amber-800">
                        {formatMins(totalBreaksTodayMin)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        {totalBreaksTodayCount} break(s) logged
                      </div>
                    </div>

                    <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                        Breaks (30d)
                      </div>
                      <div className="mt-1 text-xl font-bold tabular-nums text-stone-900">
                        {formatMins(totalBreaks30dMin)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        Rolling 30-day total
                      </div>
                    </div>

                    <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-stone-500">
                        Leave Days (30d)
                      </div>
                      <div className="mt-1 text-xl font-bold tabular-nums text-stone-900">
                        {totalLeave30dDays}{" "}
                        <span className="text-xs font-medium text-stone-500">
                          {totalLeave30dDays === 1 ? "day" : "days"}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-500">
                        Across all barbers
                      </div>
                    </div>
                  </div>

                  {/* Per-Barber Progress Cards */}
                  {progressList.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-stone-200 bg-stone-50 px-4 py-6 text-center text-xs text-stone-500">
                      No barbers added yet.
                    </div>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {progressList.map((p) => {
                        const maxBarMin = Math.max(
                          ...p.dailyProgress.map((d) =>
                            Math.max(d.avgMin, d.plannedAvgMin)
                          ),
                          30
                        );
                        const trendBadge =
                          p.trend === "improving"
                            ? {
                                label: `Improving (${p.trendDeltaMin ?? 0}m/cut)`,
                                cls: "border-emerald-200 bg-emerald-50 text-emerald-800",
                                icon: (
                                  <TrendingDown className="h-3 w-3 shrink-0" />
                                ),
                              }
                            : p.trend === "slower"
                              ? {
                                  label: `Getting Slower (+${p.trendDeltaMin ?? 0}m/cut)`,
                                  cls: "border-rose-200 bg-rose-50 text-rose-700",
                                  icon: (
                                    <TrendingUp className="h-3 w-3 shrink-0" />
                                  ),
                                }
                              : p.trend === "steady"
                                ? {
                                    label: "Steady Pace",
                                    cls: "border-stone-200 bg-stone-100 text-stone-700",
                                    icon: (
                                      <Activity className="h-3 w-3 shrink-0" />
                                    ),
                                  }
                                : {
                                    label: "Collecting Data",
                                    cls: "border-stone-200 bg-stone-50 text-stone-500",
                                    icon: <Clock className="h-3 w-3 shrink-0" />,
                                  };

                        return (
                          <div
                            key={p.barberId}
                            className="flex flex-col justify-between gap-4 rounded-xl border border-stone-200 bg-stone-50/40 p-4"
                          >
                            {/* Header */}
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700">
                                  {p.avatarUrl ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                      src={p.avatarUrl}
                                      alt={p.barberName}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    p.barberName.slice(0, 2).toUpperCase()
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="truncate text-sm font-semibold text-stone-900">
                                      {p.barberName}
                                    </span>
                                    <span
                                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                        p.dutyStatus === "on_leave"
                                          ? "border-stone-200 bg-stone-100 text-stone-600"
                                          : p.dutyStatus === "break"
                                            ? "border-amber-200 bg-amber-50 text-amber-800"
                                            : p.dutyStatus === "busy"
                                              ? "border-rose-200 bg-rose-50 text-rose-700"
                                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      }`}
                                    >
                                      {p.dutyStatus === "on_leave"
                                        ? "On Leave"
                                        : p.dutyStatus === "break"
                                          ? p.activeBreakMin
                                            ? `On Break (${p.activeBreakMin}m)`
                                            : "On Break"
                                          : p.dutyStatus === "busy"
                                            ? "Busy"
                                            : "Available"}
                                    </span>
                                  </div>
                                  <div className="truncate text-[11px] text-stone-500">
                                    {p.specialty}
                                  </div>
                                </div>
                              </div>

                              <span
                                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${trendBadge.cls}`}
                              >
                                {trendBadge.icon}
                                {trendBadge.label}
                              </span>
                            </div>

                            {/* 4-Column Metric Row */}
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                              <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                                <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
                                  Avg Cut
                                </div>
                                <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                                  {p.avgCutMin !== null
                                    ? `~${p.avgCutMin}m`
                                    : "—"}
                                </div>
                                <div className="text-[10px] tabular-nums text-stone-500">
                                  {p.paceVsMenuPct !== null
                                    ? `${p.paceVsMenuPct > 0 ? "+" : ""}${p.paceVsMenuPct}% vs menu`
                                    : `${p.timedCutsCount} cuts`}
                                </div>
                              </div>

                              <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                                <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
                                  Breaks Today
                                </div>
                                <div className="mt-0.5 text-sm font-bold tabular-nums text-amber-800">
                                  {formatMins(p.todayBreakMin)}
                                </div>
                                <div className="text-[10px] tabular-nums text-stone-500">
                                  {p.activeBreakMin !== null
                                    ? `Live: ${p.activeBreakMin}m`
                                    : `${p.todayBreakCount} break(s)`}
                                </div>
                              </div>

                              <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                                <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
                                  Breaks (30d)
                                </div>
                                <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                                  {formatMins(p.monthBreakMin)}
                                </div>
                                <div className="text-[10px] tabular-nums text-stone-500">
                                  {p.avgBreakMin !== null
                                    ? `avg ${p.avgBreakMin}m`
                                    : "0 logged"}
                                </div>
                              </div>

                              <div className="rounded-lg border border-stone-200 bg-white p-2.5">
                                <div className="text-[10px] font-medium uppercase tracking-wider text-stone-500">
                                  Leave (30d)
                                </div>
                                <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                                  {p.monthLeaveDays}d
                                </div>
                                <div className="text-[10px] tabular-nums text-stone-500">
                                  {p.totalLeaveDays}d total
                                </div>
                              </div>
                            </div>

                            {/* Day-by-Day Cutting Time Chart */}
                            <div className="rounded-lg border border-stone-200 bg-white p-3">
                              <div className="mb-2 flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-stone-800">
                                  Day-by-Day Cutting Time (Last 7 Active Days)
                                </span>
                                <span className="tabular-nums text-stone-500">
                                  {p.timedCutsCount} timed cut(s)
                                </span>
                              </div>
                              {p.dailyProgress.length === 0 ? (
                                <p className="text-[11px] text-stone-500">
                                  Day-by-day cutting trends populate automatically once real completed cuts (3 min or longer) are logged.
                                </p>
                              ) : (
                                <div className="space-y-1.5">
                                  {p.dailyProgress.map((day) => {
                                    const widthPct = Math.max(
                                      6,
                                      Math.min(
                                        100,
                                        Math.round(
                                          (day.avgMin / maxBarMin) * 100
                                        )
                                      )
                                    );
                                    const isSlow =
                                      day.avgMin > day.plannedAvgMin * 1.1;
                                    const isVerySlow =
                                      day.avgMin > day.plannedAvgMin * 1.3;
                                    return (
                                      <div
                                        key={day.dateKey}
                                        className="flex items-center gap-2 text-[11px]"
                                      >
                                        <span className="w-12 shrink-0 font-mono text-[10px] text-stone-600">
                                          {day.label}
                                        </span>
                                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                                          <div
                                            style={{ width: `${widthPct}%` }}
                                            className={`h-full rounded-full transition-all ${
                                              isVerySlow
                                                ? "bg-rose-500"
                                                : isSlow
                                                  ? "bg-amber-500"
                                                  : "bg-[#113C2D]"
                                            }`}
                                          />
                                        </div>
                                        <span className="w-10 shrink-0 text-right font-mono text-[11px] font-semibold tabular-nums text-stone-900">
                                          {day.avgMin}m
                                        </span>
                                        <span className="w-14 shrink-0 text-right text-[10px] tabular-nums text-stone-500">
                                          {day.cuts}{" "}
                                          {day.cuts === 1 ? "cut" : "cuts"}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        )}
      </main>

      <QrModal
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        shopName={settings.shopName}
        slug={slug}
        logoUrl={settings.logoUrl}
        openHours={settings.openHours}
        address={settings.address}
      />

      {checkoutBooking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-xl border border-stone-200 bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={() => setCheckoutBooking(null)}
              className="absolute right-4 top-4 rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
              aria-label="Close checkout"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
              Barbershop Checkout
            </div>
            <h3 className="mt-1 text-lg font-semibold text-stone-900">
              #{checkoutBooking.ticketCode} • {checkoutBooking.customerName}
            </h3>
            <p className="text-xs text-stone-500">
              {checkoutBooking.serviceNames}
            </p>

            <div className="my-5 rounded-lg border border-stone-200 bg-stone-50 p-4 text-center">
              <div className="text-xs text-stone-500">Total Amount Due</div>
              <div className="mt-1 font-mono text-3xl font-bold tabular-nums text-stone-900">
                {settings.currency} {checkoutBooking.totalPrice.toFixed(2)}
              </div>

              {settings.duitnowQrUrl ? (
                <div className="mt-4 flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={settings.duitnowQrUrl}
                    alt="Shop DuitNow QR"
                    className="h-44 w-44 rounded-lg border border-stone-200 bg-white object-contain p-2"
                  />
                  <span className="mt-2 text-[11px] text-stone-500">
                    Customer scans DuitNow QR to pay directly to your shop
                  </span>
                </div>
              ) : (
                <div className="mt-3 text-[11px] text-stone-500">
                  Tip: Upload your DuitNow QR in Settings to display it here.
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  handleBookingAction(
                    checkoutBooking.id,
                    "checkout",
                    undefined,
                    "cash"
                  )
                }
                className="flex flex-col items-center gap-1.5 rounded-lg border border-stone-200 bg-white py-3.5 text-xs font-semibold text-stone-900 transition hover:border-emerald-500 hover:bg-emerald-50"
              >
                <Banknote className="h-5 w-5 text-emerald-700" />
                Paid by Cash
              </button>
              <button
                type="button"
                onClick={() =>
                  handleBookingAction(
                    checkoutBooking.id,
                    "checkout",
                    undefined,
                    "duitnow_qr"
                  )
                }
                className="flex flex-col items-center gap-1.5 rounded-lg border border-stone-200 bg-white py-3.5 text-xs font-semibold text-stone-900 transition hover:border-[#113C2D] hover:bg-[#113C2D]/5"
              >
                <QrCode className="h-5 w-5 text-[#113C2D]" />
                Paid by DuitNow QR
              </button>
            </div>
          </div>
        </div>
      )}

      {addWalkInOpen && (() => {
        const activeSvcList = services.filter((s) => s.isActive);
        const pickedServices = activeSvcList.filter((s) =>
          walkInServiceIds.includes(s.id)
        );
        const pickedMinutes = pickedServices.reduce(
          (sum, s) => sum + s.durationMin,
          0
        );
        const pickedPrice = pickedServices.reduce((sum, s) => sum + s.price, 0);
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-sm">
            <form
              onSubmit={handleCreateWalkIn}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
            >
              <button
                type="button"
                onClick={() => setAddWalkInOpen(false)}
                className="absolute right-4 top-4 rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                aria-label="Close add walk-in modal"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#113C2D]">
                Staff-Assisted Check-In
              </div>
              <h3 className="mt-0.5 text-lg font-semibold text-stone-900">
                Add Walk-In Customer
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                Key in customer details for guests who need help joining the
                queue.
              </p>

              <div className="mt-5 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-700">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      autoFocus
                      required
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      placeholder="e.g. Ahmad"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-700">
                      Phone / WhatsApp{" "}
                      <span className="font-normal text-stone-400">
                        (Optional)
                      </span>
                    </label>
                    <input
                      type="tel"
                      value={walkInPhone}
                      onChange={(e) =>
                        setWalkInPhone(
                          e.target.value.replace(/[^0-9+\-\s]/g, "")
                        )
                      }
                      placeholder="e.g. 0123456789"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                    />
                    <p className="mt-1 text-[10px] text-stone-400">
                      Optional — add if customer wants loyalty stamps or alerts.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-stone-700">
                    Services *
                  </label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeSvcList.map((svc) => {
                      const selected = walkInServiceIds.includes(svc.id);
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() =>
                            setWalkInServiceIds((prev) =>
                              prev.includes(svc.id)
                                ? prev.filter((id) => id !== svc.id)
                                : [...prev, svc.id]
                            )
                          }
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                            selected
                              ? "border-[#113C2D] bg-[#113C2D]/5 text-stone-900 ring-1 ring-[#113C2D]"
                              : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                          }`}
                        >
                          <div className="min-w-0 pr-2">
                            <div className="truncate font-semibold">
                              {svc.name}
                            </div>
                            <div className="text-[11px] text-stone-500">
                              {svc.durationMin}m
                            </div>
                          </div>
                          <span className="shrink-0 font-mono font-semibold text-[#113C2D]">
                            {settings.currency} {svc.price}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-700">
                      Preferred Barber
                    </label>
                    <select
                      value={walkInBarberId}
                      onChange={(e) => setWalkInBarberId(e.target.value)}
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-800 focus:border-[#113C2D] focus:outline-none"
                    >
                      <option value="">Any Available Barber</option>
                      {barbers
                        .filter(
                          (b) => b.isOnDuty && b.dutyStatus !== "on_leave"
                        )
                        .map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}{" "}
                            {b.isBusy
                              ? "(Busy)"
                              : b.dutyStatus === "break"
                                ? "(On Break)"
                                : "(Available)"}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-stone-700">
                      Style Note{" "}
                      <span className="font-normal text-stone-400">
                        (Optional)
                      </span>
                    </label>
                    <input
                      type="text"
                      value={walkInStyleNote}
                      onChange={(e) => setWalkInStyleNote(e.target.value)}
                      placeholder="e.g. Low taper, trim beard"
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-[#113C2D] focus:outline-none"
                    />
                  </div>
                </div>

                {walkInError && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {walkInError}
                  </div>
                )}

                <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center">
                  <div className="text-xs font-semibold tabular-nums text-stone-700">
                    {pickedServices.length > 0
                      ? `${pickedServices.length} service(s) • ${pickedMinutes}m • ${settings.currency} ${pickedPrice}`
                      : "Select at least 1 service"}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setAddWalkInOpen(false)}
                      className="rounded-lg border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-600 hover:bg-stone-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={walkInSubmitting || pickedServices.length === 0}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#113C2D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0C2C21] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      {walkInSubmitting ? "Adding..." : "Add to Queue"}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        );
      })()}

      <AdminGuideModal
        open={guideOpen}
        isProPlan={hasProFeatures(settings.plan, settings.trialEndsAt)}
        onJumpTab={(nextTab) => setTab(nextTab)}
        onClose={() => {
          setGuideOpen(false);
          try {
            localStorage.setItem(`barbers_admin_guide_${slug}`, "1");
          } catch {
            // Ignore storage errors
          }
        }}
      />
    </div>
  );
}
