export interface ShopSettings {
  id: number;
  slug: string;
  shopName: string;
  tagline: string;
  logoUrl: string;
  duitnowQrUrl: string;
  youtubeUrl: string;
  ownerName: string;
  phone: string;
  email: string;
  ssmName: string;
  ssmNumber: string;
  address: string;
  currency: string;
  defaultDurationMin: number;
  openHours: string;
  openTime: string;
  closeTime: string;
  plan: "trial" | "starter" | "pro" | "enterprise" | "lifetime";
  subscriptionStatus: "pending" | "active";
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
  renewalRemindedAt?: number | null;
  adminPin: string;
  ownerPin: string;
  gracePeriodMin: number;
  depositAmount: number;
  voiceCalloutEnabled: boolean;
  voiceCalloutVoice: string;
  upsellEnabled: boolean;
  dailySummaryEnabled: boolean;
  dailySummarySentDate?: string | null;
  loyaltyEnabled: boolean;
  loyaltyStampsRequired: number;
  loyaltyRewardLabel: string;
  loyaltyDiscountAmount: number;
}

export interface ShopSummary {
  id: number;
  slug: string;
  shopName: string;
  logoUrl: string;
  address: string;
  ssmNumber: string;
  email: string;
  phone: string;
  ownerName: string;
  plan: string;
  subscriptionStatus: string;
  trialEndsAt?: number | null;
  nextBillingAt?: number | null;
  renewalRemindedAt?: number | null;
  barberCount: number;
  serviceCount: number;
  queueCount: number;
}

export interface Service {
  id: number;
  shopId: number;
  name: string;
  description: string;
  price: number;
  durationMin: number;
  category: string;
  isActive: boolean;
  sortOrder: number;
}

export interface ServiceUpsell {
  id: number;
  shopId: number;
  name: string;
  pitch: string;
  price: number;
  durationMin: number;
  triggerCategory: string;
  isActive: boolean;
  sortOrder: number;
}

export interface DailySummaryMetrics {
  dateLabel: string;
  dateIso: string;
  currency: string;
  shopName: string;
  totalRevenue: number;
  cashRevenue: number;
  qrRevenue: number;
  paidCuts: number;
  topBarberName: string | null;
  topBarberRevenue: number;
  topBarberCuts: number;
  repeatCustomers: number;
  newCustomers: number;
  noShows: number;
  cancelled: number;
}

export type BarberDutyStatus = "available" | "busy" | "break" | "on_leave";

export interface Barber {
  id: number;
  shopId: number;
  name: string;
  specialty: string;
  avatarColor: string;
  avatarUrl: string;
  isOnDuty: boolean;
  dutyStatus: BarberDutyStatus;
  commissionPct?: number;
}

export type BookingStatus =
  | "waiting"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";
export type BookingType = "walk_in" | "pre_book";
export type PaymentMethod = "cash" | "duitnow_qr" | "card" | "";
export type PaymentStatus = "unpaid" | "paid";

export interface Booking {
  id: number;
  shopId: number;
  ticketCode: string;
  customerName: string;
  customerPhone: string;
  marketingOptIn: boolean;
  barberId: number | null;
  barberName: string;
  serviceIds: number[];
  serviceNames: string;
  totalDurationMin: number;
  totalPrice: number;
  bookingType: BookingType;
  scheduledAt: number | null;
  depositRef: string;
  styleNote: string;
  loyaltyRewardApplied: boolean;
  loyaltyDiscountAmount: number;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  createdAt: number;
  startedAt: number | null;
  estimatedEndAt: number | null;
  completedAt: number | null;
  estimatedWaitMin?: number;
  predictedDurationMin?: number;
}

export interface CustomerRecord {
  id: number;
  shopId: number;
  name: string;
  phone: string;
  marketingOptIn: boolean;
  visitsCount: number;
  noShowCount: number;
  totalSpent: number;
  lastVisitAt: number;
  loyaltyStamps: number;
  loyaltyRedeemedCount: number;
}

export interface LoyaltyStatus {
  enabled: boolean;
  found: boolean;
  customerName?: string;
  stamps: number;
  stampsRequired: number;
  redeemedCount: number;
  rewardReady: boolean;
  rewardLabel: string;
  discountAmount: number;
}

export interface NotificationLog {
  id: number;
  shopId: number;
  customerName: string;
  customerPhone: string;
  channel: "whatsapp_cloud" | "twilio_sms" | "simulated";
  eventType:
    | "queue_next"
    | "prebook_confirmed"
    | "prebook_3h"
    | "prebook_1h"
    | "prebook_30m"
    | "monthly_reminder"
    | "subscription_renewal";
  message: string;
  status: "sent" | "logged";
  createdAt: number;
}

export interface BarberWithStatus extends Barber {
  isBusy: boolean;
  currentJob: Booking | null;
  remainingMin: number;
  waitingCount: number;
  estimatedWaitMin: number;
  paceFactor?: number;
  avgCutMin?: number | null;
  learnedCutsCount?: number;
}

export interface BarberRevenueStat {
  barberId: number;
  barberName: string;
  specialty: string;
  avatarUrl: string;
  commissionPct: number;
  todayRevenue: number;
  todayCashRevenue: number;
  todayQrRevenue: number;
  todayCommissionAmount: number;
  todayShopNetAmount: number;
  todayCuts: number;
  monthRevenue: number;
  monthCashRevenue: number;
  monthQrRevenue: number;
  monthCommissionAmount: number;
  monthShopNetAmount: number;
  monthCuts: number;
  allTimeRevenue: number;
  allTimeCuts: number;
}

export interface EnterpriseBranchSummary {
  id: number;
  slug: string;
  shopName: string;
  address: string;
  openHours: string;
  barberCount: number;
  queueCount: number;
  todayRevenue: number;
  todayPaidCount: number;
  monthRevenue: number;
  monthPaidCount: number;
}

export interface BarberDailyCutProgress {
  dateKey: string;
  label: string;
  cuts: number;
  avgMin: number;
  plannedAvgMin: number;
}

export interface BarberProgressReport {
  barberId: number;
  barberName: string;
  specialty: string;
  avatarUrl: string;
  dutyStatus: BarberDutyStatus;
  avgCutMin: number | null;
  recentAvgCutMin: number | null;
  priorAvgCutMin: number | null;
  trendDeltaMin: number | null;
  trend: "improving" | "slower" | "steady" | "insufficient";
  paceVsMenuPct: number | null;
  timedCutsCount: number;
  dailyProgress: BarberDailyCutProgress[];
  todayBreakMin: number;
  todayBreakCount: number;
  monthBreakMin: number;
  monthBreakCount: number;
  avgBreakMin: number | null;
  activeBreakMin: number | null;
  monthLeaveDays: number;
  totalLeaveDays: number;
}

export interface ShopState {
  settings: ShopSettings;
  services: Service[];
  upsells: ServiceUpsell[];
  branches: EnterpriseBranchSummary[];
  barbers: BarberWithStatus[];
  queue: Booking[];
  preBookings: Booking[];
  activeJobs: Booking[];
  recentCompleted: Booking[];
  customers: CustomerRecord[];
  notifications: NotificationLog[];
  todayRevenue: number;
  todayCashRevenue: number;
  learnedNewWalkInWaitMin?: number;
  learnedSamplesTotal?: number;
  barberProgress?: BarberProgressReport[];
  peakAdvisor?: {
    quietHoursLabel: string;
    peakHoursLabel: string;
    isPeakNow: boolean;
    sampleSize: number;
  };
  todayQrRevenue: number;
  todayPaidCount: number;
  monthRevenue: number;
  monthCashRevenue: number;
  monthQrRevenue: number;
  monthPaidCount: number;
  barberStats: BarberRevenueStat[];
  serverTime: number;
}

export interface SaasPlanConfig {
  id: "trial" | "starter" | "pro" | "enterprise";
  name: string;
  priceMyr: number;
  yearlyPriceMyr: number;
  description: string;
  features: string[];
  highlight: boolean;
}

export interface TrafficBreakdownItem {
  label: string;
  views: number;
  uniques: number;
}

export interface RecentVisitItem {
  id: number;
  path: string;
  source: string;
  referrer: string;
  country: string;
  city: string;
  device: string;
  createdAt: number;
}

export interface TrafficAnalytics {
  days: number;
  todayViews: number;
  todayUniques: number;
  periodViews: number;
  periodUniques: number;
  sources: TrafficBreakdownItem[];
  locations: TrafficBreakdownItem[];
  pages: TrafficBreakdownItem[];
  devices: TrafficBreakdownItem[];
  recent: RecentVisitItem[];
}

export interface PlatformAlertRecord {
  id: number;
  eventType: string;
  shopSlug: string;
  shopName: string;
  plan: string;
  billingCycle: string;
  amountMyr: number;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  emailSent: boolean;
  createdAt: number;
}
