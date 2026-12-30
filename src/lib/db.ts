import fs from "node:fs";
import path from "node:path";
import { createClient, type Client, type InValue } from "@libsql/client";
import {
  formatOpenHoursRange,
  getMalaysiaDateKey,
  isWithinWorkingHours,
} from "./hours";
import {
  getMaxBarbers,
  getMaxBranchesForPlan,
  getShopBlockReason,
  hasProFeatures,
} from "./plans";
import { DEMO_SHOP_SLUG } from "./demoGuard";
import {
  buildBarberProgressReports,
  buildPaceProfile,
  parseServiceIds,
  predictBookingDurationMin,
  simulateQueueWaitTimes,
  type BarberStatusLogSample,
  type CompletedCutSample,
} from "./paceLearning";
import type {
  Barber,
  BarberDutyStatus,
  BarberRevenueStat,
  BarberWithStatus,
  Booking,
  BookingStatus,
  DailySummaryMetrics,
  EnterpriseBranchSummary,
  LoyaltyStatus,
  NotificationLog,
  PlatformAlertRecord,
  RecentVisitItem,
  SaasPlanConfig,
  Service,
  ServiceUpsell,
  ShopSettings,
  ShopState,
  ShopSummary,
  TrafficAnalytics,
  TrafficBreakdownItem,
} from "./types";

const globalForDb = globalThis as unknown as {
  __libsqlClient?: Client;
  __libsqlInitPromise?: Promise<void>;
};

function getClient(): Client {
  if (!globalForDb.__libsqlClient) {
    const tursoUrl = process.env.TURSO_DATABASE_URL;
    const tursoToken = process.env.TURSO_AUTH_TOKEN;

    if (tursoUrl) {
      globalForDb.__libsqlClient = createClient({
        url: tursoUrl,
        authToken: tursoToken,
      });
    } else {
      const dataDir = path.join(process.cwd(), "data");
      fs.mkdirSync(dataDir, { recursive: true });
      const dbPath = path.join(dataDir, "barbershop-saas.db");
      globalForDb.__libsqlClient = createClient({
        url: `file:${dbPath}`,
      });
    }
  }
  return globalForDb.__libsqlClient;
}

const SCHEMA_VERSION = "2026-12-29-v13";

async function getDb(): Promise<Client> {
  const client = getClient();
  if (!globalForDb.__libsqlInitPromise) {
    globalForDb.__libsqlInitPromise = (async () => {
      try {
        const verRes = await client.execute(
          "SELECT value FROM platform_config WHERE key = 'schema_version' LIMIT 1"
        );
        if (String(verRes.rows[0]?.value ?? "") === SCHEMA_VERSION) {
          return;
        }
      } catch {
        // Table missing on fresh DB — proceed to initialize schema
      }
      await initSchema(client);
      await seedIfEmpty(client);
      await client.execute({
        sql: `INSERT INTO platform_config (key, value) VALUES ('schema_version', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        args: [SCHEMA_VERSION],
      });
    })();
  }
  await globalForDb.__libsqlInitPromise;
  return client;
}

async function initSchema(db: Client): Promise<void> {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS shops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT 'Scan QR, pick your service & barber — zero counter wait.',
      logo_url TEXT NOT NULL DEFAULT '',
      duitnow_qr_url TEXT NOT NULL DEFAULT '',
      owner_name TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      ssm_name TEXT NOT NULL DEFAULT '',
      ssm_number TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'RM',
      default_duration_min INTEGER NOT NULL DEFAULT 30,
      open_hours TEXT NOT NULL DEFAULT '10:00 AM – 10:00 PM',
      plan TEXT NOT NULL DEFAULT 'pro',
      subscription_status TEXT NOT NULL DEFAULT 'active',
      admin_pin TEXT NOT NULL DEFAULT '1234',
      grace_period_min INTEGER NOT NULL DEFAULT 15,
      deposit_amount REAL NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 30,
      category TEXT NOT NULL DEFAULT 'Haircut',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS barbers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      specialty TEXT NOT NULL DEFAULT 'Master Barber',
      avatar_color TEXT NOT NULL DEFAULT '#D4A853',
      is_on_duty INTEGER NOT NULL DEFAULT 1,
      duty_status TEXT NOT NULL DEFAULT 'available',
      commission_pct REAL NOT NULL DEFAULT 50
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      ticket_code TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL DEFAULT '',
      marketing_opt_in INTEGER NOT NULL DEFAULT 1,
      barber_id INTEGER REFERENCES barbers(id) ON DELETE SET NULL,
      service_ids TEXT NOT NULL,
      service_names TEXT NOT NULL,
      total_duration_min INTEGER NOT NULL DEFAULT 30,
      total_price REAL NOT NULL DEFAULT 0,
      booking_type TEXT NOT NULL DEFAULT 'walk_in',
      scheduled_at INTEGER,
      deposit_ref TEXT NOT NULL DEFAULT '',
      reminded_3h INTEGER NOT NULL DEFAULT 0,
      reminded_1h INTEGER NOT NULL DEFAULT 0,
      reminded_30m INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'waiting',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      payment_method TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      started_at INTEGER,
      estimated_end_at INTEGER,
      completed_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      marketing_opt_in INTEGER NOT NULL DEFAULT 1,
      visits_count INTEGER NOT NULL DEFAULT 0,
      total_spent REAL NOT NULL DEFAULT 0,
      no_show_count INTEGER NOT NULL DEFAULT 0,
      last_visit_at INTEGER NOT NULL,
      UNIQUE(shop_id, phone)
    );

    CREATE TABLE IF NOT EXISTS notifications_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'simulated',
      event_type TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'logged',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_services_shop ON services(shop_id);
    CREATE INDEX IF NOT EXISTS idx_barbers_shop ON barbers(shop_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_shop_status ON bookings(shop_id, status);
    CREATE INDEX IF NOT EXISTS idx_bookings_shop_paid ON bookings(shop_id, payment_status, completed_at);
    CREATE INDEX IF NOT EXISTS idx_customers_shop ON customers(shop_id, last_visit_at);
    CREATE INDEX IF NOT EXISTS idx_notif_shop ON notifications_log(shop_id, created_at);

    CREATE TABLE IF NOT EXISTS barber_status_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      barber_id INTEGER NOT NULL REFERENCES barbers(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      started_at INTEGER NOT NULL,
      ended_at INTEGER
    );
    CREATE INDEX IF NOT EXISTS idx_barber_status_logs_shop ON barber_status_logs(shop_id, barber_id, started_at);

    CREATE TABLE IF NOT EXISTS saas_plans (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price_myr REAL NOT NULL,
      yearly_price_myr REAL NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      features_json TEXT NOT NULL,
      highlight INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS platform_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_upsells (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      pitch TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 10,
      trigger_category TEXT NOT NULL DEFAULT 'All',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_upsells_shop ON service_upsells(shop_id);

    CREATE TABLE IF NOT EXISTS page_visits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      path TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Direct',
      referrer TEXT NOT NULL DEFAULT '',
      utm_source TEXT NOT NULL DEFAULT '',
      utm_medium TEXT NOT NULL DEFAULT '',
      utm_campaign TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'Unknown',
      city TEXT NOT NULL DEFAULT '',
      device TEXT NOT NULL DEFAULT 'Desktop',
      visitor_id TEXT NOT NULL DEFAULT 'anon',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_visits_created ON page_visits(created_at);

    CREATE TABLE IF NOT EXISTS platform_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      shop_slug TEXT NOT NULL,
      shop_name TEXT NOT NULL,
      plan TEXT NOT NULL,
      billing_cycle TEXT NOT NULL DEFAULT '',
      amount_myr REAL NOT NULL DEFAULT 0,
      owner_name TEXT NOT NULL DEFAULT '',
      owner_email TEXT NOT NULL DEFAULT '',
      owner_phone TEXT NOT NULL DEFAULT '',
      email_sent INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_platform_alerts_created ON platform_alerts(created_at);

    CREATE TABLE IF NOT EXISTS payment_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop_slug TEXT NOT NULL,
      shop_name TEXT NOT NULL,
      owner_name TEXT NOT NULL DEFAULT '',
      owner_email TEXT NOT NULL DEFAULT '',
      owner_phone TEXT NOT NULL DEFAULT '',
      ssm_number TEXT NOT NULL DEFAULT '',
      plan TEXT NOT NULL,
      billing_cycle TEXT NOT NULL DEFAULT 'monthly',
      amount_myr REAL NOT NULL DEFAULT 0,
      bill_code TEXT NOT NULL,
      checkout_url TEXT NOT NULL DEFAULT '',
      external_ref TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_payment',
      toyyibpay_status_id TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_payment_attempts_created ON payment_attempts(created_at);
    CREATE INDEX IF NOT EXISTS idx_payment_attempts_bill_code ON payment_attempts(bill_code);
    CREATE INDEX IF NOT EXISTS idx_payment_attempts_slug ON payment_attempts(shop_slug);
  `);

  // Safe migrations for existing local DBs
  const shopColsRes = await db.execute("PRAGMA table_info(shops)");
  const existingShopCols = new Set(shopColsRes.rows.map((r) => String(r.name)));
  const shopAdditions: [string, string][] = [
    ["logo_url", "TEXT NOT NULL DEFAULT ''"],
    ["duitnow_qr_url", "TEXT NOT NULL DEFAULT ''"],
    ["owner_name", "TEXT NOT NULL DEFAULT ''"],
    ["phone", "TEXT NOT NULL DEFAULT ''"],
    ["email", "TEXT NOT NULL DEFAULT ''"],
    ["welcome_emails_sent", "INTEGER NOT NULL DEFAULT 0"],
    ["ssm_name", "TEXT NOT NULL DEFAULT ''"],
    ["ssm_number", "TEXT NOT NULL DEFAULT ''"],
    ["address", "TEXT NOT NULL DEFAULT ''"],
    ["subscription_status", "TEXT NOT NULL DEFAULT 'active'"],
    ["grace_period_min", "INTEGER NOT NULL DEFAULT 15"],
    ["deposit_amount", "REAL NOT NULL DEFAULT 0"],
    ["open_time", "TEXT NOT NULL DEFAULT '10:00'"],
    ["close_time", "TEXT NOT NULL DEFAULT '22:00'"],
    ["owner_pin", "TEXT NOT NULL DEFAULT '0000'"],
    ["youtube_url", "TEXT NOT NULL DEFAULT 'https://www.youtube.com/watch?v=Dx5qFachd3A'"],
    ["trial_ends_at", "INTEGER"],
    ["voice_callout_enabled", "INTEGER NOT NULL DEFAULT 0"],
    ["voice_callout_voice", "TEXT NOT NULL DEFAULT ''"],
    ["next_billing_at", "INTEGER"],
    ["renewal_reminded_at", "INTEGER"],
    ["upsell_enabled", "INTEGER NOT NULL DEFAULT 0"],
    ["daily_summary_enabled", "INTEGER NOT NULL DEFAULT 0"],
    ["daily_summary_sent_date", "TEXT NOT NULL DEFAULT ''"],
    ["loyalty_enabled", "INTEGER NOT NULL DEFAULT 0"],
    ["loyalty_stamps_required", "INTEGER NOT NULL DEFAULT 5"],
    ["loyalty_reward_label", "TEXT NOT NULL DEFAULT 'RM 10 Off Your Next Cut'"],
    ["loyalty_discount_amount", "REAL NOT NULL DEFAULT 10"],
    ["terms_accepted_at", "INTEGER"],
    ["owner_marketing_opt_in", "INTEGER NOT NULL DEFAULT 0"],
  ];
  for (const [col, def] of shopAdditions) {
    if (!existingShopCols.has(col)) {
      await db.execute(`ALTER TABLE shops ADD COLUMN ${col} ${def}`);
    }
  }

  const planColsRes = await db.execute("PRAGMA table_info(saas_plans)");
  const existingPlanCols = new Set(planColsRes.rows.map((r) => String(r.name)));
  if (!existingPlanCols.has("yearly_price_myr")) {
    await db.execute(
      "ALTER TABLE saas_plans ADD COLUMN yearly_price_myr REAL NOT NULL DEFAULT 0"
    );
  }
  await db.execute(
    "UPDATE saas_plans SET yearly_price_myr = ROUND(price_myr * 10) WHERE id != 'trial' AND yearly_price_myr = 0 AND price_myr > 0"
  );

  const bookingColsRes = await db.execute("PRAGMA table_info(bookings)");
  const existingBookingCols = new Set(
    bookingColsRes.rows.map((r) => String(r.name))
  );
  const bookingAdditions: [string, string][] = [
    ["marketing_opt_in", "INTEGER NOT NULL DEFAULT 1"],
    ["payment_status", "TEXT NOT NULL DEFAULT 'unpaid'"],
    ["payment_method", "TEXT NOT NULL DEFAULT ''"],
    ["booking_type", "TEXT NOT NULL DEFAULT 'walk_in'"],
    ["scheduled_at", "INTEGER"],
    ["deposit_ref", "TEXT NOT NULL DEFAULT ''"],
    ["style_note", "TEXT NOT NULL DEFAULT ''"],
    ["reminded_3h", "INTEGER NOT NULL DEFAULT 0"],
    ["reminded_1h", "INTEGER NOT NULL DEFAULT 0"],
    ["reminded_30m", "INTEGER NOT NULL DEFAULT 0"],
    ["loyalty_reward_applied", "INTEGER NOT NULL DEFAULT 0"],
    ["loyalty_discount_amount", "REAL NOT NULL DEFAULT 0"],
  ];
  for (const [col, def] of bookingAdditions) {
    if (!existingBookingCols.has(col)) {
      await db.execute(`ALTER TABLE bookings ADD COLUMN ${col} ${def}`);
    }
  }

  const custColsRes = await db.execute("PRAGMA table_info(customers)");
  const existingCustCols = new Set(custColsRes.rows.map((r) => String(r.name)));
  if (!existingCustCols.has("no_show_count")) {
    await db.execute(
      "ALTER TABLE customers ADD COLUMN no_show_count INTEGER NOT NULL DEFAULT 0"
    );
  }
  if (!existingCustCols.has("loyalty_stamps")) {
    await db.execute(
      "ALTER TABLE customers ADD COLUMN loyalty_stamps INTEGER NOT NULL DEFAULT 0"
    );
  }
  if (!existingCustCols.has("loyalty_redeemed_count")) {
    await db.execute(
      "ALTER TABLE customers ADD COLUMN loyalty_redeemed_count INTEGER NOT NULL DEFAULT 0"
    );
  }

  const barberColsRes = await db.execute("PRAGMA table_info(barbers)");
  const existingBarberCols = new Set(
    barberColsRes.rows.map((r) => String(r.name))
  );
  if (!existingBarberCols.has("avatar_url")) {
    await db.execute(
      "ALTER TABLE barbers ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''"
    );
  }
  if (!existingBarberCols.has("duty_status")) {
    await db.execute(
      "ALTER TABLE barbers ADD COLUMN duty_status TEXT NOT NULL DEFAULT 'available'"
    );
    await db.execute(
      "UPDATE barbers SET duty_status = CASE WHEN is_on_duty = 0 THEN 'on_leave' ELSE 'available' END"
    );
  }
  if (!existingBarberCols.has("commission_pct")) {
    await db.execute(
      "ALTER TABLE barbers ADD COLUMN commission_pct REAL NOT NULL DEFAULT 50"
    );
  }

  // One-time seed of smart upsell add-ons ONLY for the crown-blade demo shop
  const demoShopRes = await db.execute({
    sql: "SELECT id FROM shops WHERE slug = ? LIMIT 1",
    args: [DEMO_SHOP_SLUG],
  });
  const demoShopId = demoShopRes.rows[0]?.id != null ? Number(demoShopRes.rows[0].id) : null;
  if (demoShopId != null) {
    const cntRes = await db.execute({
      sql: "SELECT COUNT(*) as cnt FROM service_upsells WHERE shop_id = ?",
      args: [demoShopId],
    });
    if (Number(cntRes.rows[0]?.cnt ?? 0) === 0) {
      await db.execute({
        sql: "UPDATE shops SET upsell_enabled = 1 WHERE id = ?",
        args: [demoShopId],
      });
      const seeds: Array<[string, string, number, number, string, number]> = [
        [
          "Hot Towel Beard Trim",
          "Finish your cut with a steaming towel & sharp beard line-up.",
          15,
          10,
          "Haircut",
          1,
        ],
        [
          "Cooling Scalp Detox Wash",
          "Mint shampoo cleanse & quick head massage after clipping.",
          12,
          10,
          "All",
          2,
        ],
        [
          "Razor Line-Up & Eyebrow Tidy",
          "Crisp hairline detailing and neat eyebrow cleanup.",
          10,
          10,
          "All",
          3,
        ],
      ];
      for (const [name, pitch, price, dur, cat, order] of seeds) {
        await db.execute({
          sql: `INSERT INTO service_upsells (shop_id, name, pitch, price, duration_min, trigger_category, is_active, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
          args: [demoShopId, name, pitch, price, dur, cat, order],
        });
      }
    }

    // One-time demo loyalty card seed ONLY for crown-blade
    const custCntRes = await db.execute({
      sql: "SELECT COUNT(*) as cnt FROM customers WHERE shop_id = ?",
      args: [demoShopId],
    });
    if (Number(custCntRes.rows[0]?.cnt ?? 0) === 0) {
      await db.execute({
        sql: `UPDATE shops
              SET loyalty_enabled = 1,
                  loyalty_stamps_required = 5,
                  loyalty_reward_label = 'RM 10 Off Your Next Cut',
                  loyalty_discount_amount = 10
              WHERE id = ?`,
        args: [demoShopId],
      });
      const demoNow = Date.now();
      await db.execute({
        sql: `INSERT OR IGNORE INTO customers (shop_id, name, phone, marketing_opt_in, visits_count, total_spent, last_visit_at, loyalty_stamps, loyalty_redeemed_count)
              VALUES (?, 'Farid', '0123456789', 1, 5, 175, ?, 5, 0)`,
        args: [demoShopId, demoNow - 5 * 86_400_000],
      });
      await db.execute({
        sql: `INSERT OR IGNORE INTO customers (shop_id, name, phone, marketing_opt_in, visits_count, total_spent, last_visit_at, loyalty_stamps, loyalty_redeemed_count)
              VALUES (?, 'Amirul', '0172223344', 1, 3, 95, ?, 3, 0)`,
        args: [demoShopId, demoNow - 10 * 86_400_000],
      });
    }
  }
}

async function seedDefaultServicesForShop(
  db: Client,
  shopId: number,
  defaultDuration: number
): Promise<number[]> {
  const sql = `INSERT INTO services (shop_id, name, description, price, duration_min, category, is_active, sort_order)
               VALUES (?, ?, ?, ?, ?, ?, 1, ?)`;

  const s1 = await db.execute({
    sql,
    args: [
      shopId,
      "Classic Haircut",
      "Precision scissor & clipper cut with neck shave and styling.",
      25,
      defaultDuration,
      "Haircut",
      1,
    ],
  });
  const s2 = await db.execute({
    sql,
    args: [
      shopId,
      "Skin Fade / Taper",
      "Seamless zero-gap fade with sharp line-up.",
      35,
      defaultDuration,
      "Haircut",
      2,
    ],
  });
  const s3 = await db.execute({
    sql,
    args: [
      shopId,
      "Haircut + Beard Trim",
      "Full haircut paired with beard shaping and razor finish.",
      45,
      defaultDuration + 15,
      "Combo",
      3,
    ],
  });
  await db.execute({
    sql,
    args: [
      shopId,
      "Beard Trim & Hot Towel",
      "Detailed beard sculpting with warm towel conditioning.",
      20,
      20,
      "Beard",
      4,
    ],
  });
  await db.execute({
    sql,
    args: [
      shopId,
      "Kids Cut (Under 12)",
      "Gentle, clean cut for young gentlemen.",
      20,
      25,
      "Haircut",
      5,
    ],
  });
  await db.execute({
    sql,
    args: [
      shopId,
      "Hair Wash & Styling",
      "Refreshing scalp massage wash, blow-dry & pomade finish.",
      15,
      15,
      "Add-On",
      6,
    ],
  });

  return [
    Number(s1.lastInsertRowid),
    Number(s2.lastInsertRowid),
    Number(s3.lastInsertRowid),
  ];
}

async function seedIfEmpty(db: Client): Promise<void> {
  const countRes = await db.execute("SELECT COUNT(*) as cnt FROM shops");
  const cnt = Number(countRes.rows[0]?.cnt ?? 0);
  if (cnt > 0) return;

  const now = Date.now();
  const insertShopSql = `INSERT INTO shops (slug, name, tagline, currency, default_duration_min, open_hours, plan, subscription_status, admin_pin, created_at)
                         VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`;

  // Demo Shop 1: Crown & Blade
  const shop1Res = await db.execute({
    sql: insertShopSql,
    args: [
      "crown-blade",
      "Crown & Blade Barbershop",
      "Scan QR, pick your service & barber — zero counter wait.",
      "RM",
      30,
      "10:00 AM – 10:00 PM",
      "pro",
      "1234",
      now,
    ],
  });
  const shop1Id = Number(shop1Res.lastInsertRowid);
  const [s1, s2, s3] = await seedDefaultServicesForShop(db, shop1Id, 30);

  const insertBarberSql =
    "INSERT INTO barbers (shop_id, name, specialty, avatar_color, is_on_duty) VALUES (?, ?, ?, ?, 1)";
  const b1Res = await db.execute({
    sql: insertBarberSql,
    args: [shop1Id, "Aiman", "Fade & Taper Specialist", "#D4A853"],
  });
  const b2Res = await db.execute({
    sql: insertBarberSql,
    args: [shop1Id, "Hakim", "Classic & Scissor Cut", "#38BDF8"],
  });
  const b3Res = await db.execute({
    sql: insertBarberSql,
    args: [shop1Id, "Zul", "Beard & Hot Towel Pro", "#A78BFA"],
  });
  await db.execute({
    sql: insertBarberSql,
    args: [shop1Id, "Danial", "All-Rounder & Kids Cut", "#34D399"],
  });

  const b1 = Number(b1Res.lastInsertRowid);
  const b2 = Number(b2Res.lastInsertRowid);
  const b3 = Number(b3Res.lastInsertRowid);

  const insertBookingSql = `INSERT INTO bookings (
    shop_id, ticket_code, customer_name, customer_phone, barber_id,
    service_ids, service_names, total_duration_min, total_price,
    status, created_at, started_at, estimated_end_at, completed_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  await db.execute({
    sql: insertBookingSql,
    args: [
      shop1Id,
      "A01",
      "Faris",
      "012-3456789",
      b1,
      JSON.stringify([s2]),
      "Skin Fade / Taper",
      30,
      35,
      "in_progress",
      now - 14 * 60_000,
      now - 12 * 60_000,
      now + 18 * 60_000,
      null,
    ],
  });
  await db.execute({
    sql: insertBookingSql,
    args: [
      shop1Id,
      "A02",
      "Amirul",
      "013-9876543",
      b3,
      JSON.stringify([s3]),
      "Haircut + Beard Trim",
      45,
      45,
      "in_progress",
      now - 22 * 60_000,
      now - 20 * 60_000,
      now + 25 * 60_000,
      null,
    ],
  });
  await db.execute({
    sql: insertBookingSql,
    args: [
      shop1Id,
      "A03",
      "Haziq",
      "019-2223344",
      b1,
      JSON.stringify([s1]),
      "Classic Haircut",
      30,
      25,
      "waiting",
      now - 8 * 60_000,
      null,
      null,
      null,
    ],
  });
  await db.execute({
    sql: insertBookingSql,
    args: [
      shop1Id,
      "A04",
      "Imran",
      "017-5556677",
      b2,
      JSON.stringify([s1]),
      "Classic Haircut",
      30,
      25,
      "waiting",
      now - 3 * 60_000,
      null,
      null,
      null,
    ],
  });

  // Demo Shop 2: Amigos 5
  const shop2Res = await db.execute({
    sql: insertShopSql,
    args: [
      "amigos5",
      "Amigos 5 Barbershop",
      "Live walk-in queue & barber chair status — scan & relax.",
      "RM",
      30,
      "11:00 AM – 11:00 PM",
      "pro",
      "1234",
      now,
    ],
  });
  const shop2Id = Number(shop2Res.lastInsertRowid);
  const [aS1] = await seedDefaultServicesForShop(db, shop2Id, 30);
  const aB1Res = await db.execute({
    sql: insertBarberSql,
    args: [shop2Id, "Syafiq", "Senior Barber", "#D4A853"],
  });
  await db.execute({
    sql: insertBarberSql,
    args: [shop2Id, "Nabil", "Fade Specialist", "#38BDF8"],
  });
  await db.execute({
    sql: insertBarberSql,
    args: [shop2Id, "Irfan", "Classic & Beard", "#34D399"],
  });

  await db.execute({
    sql: insertBookingSql,
    args: [
      shop2Id,
      "A01",
      "Rizal",
      "012-8889900",
      Number(aB1Res.lastInsertRowid),
      JSON.stringify([aS1]),
      "Classic Haircut",
      30,
      25,
      "in_progress",
      now - 10 * 60_000,
      now - 10 * 60_000,
      now + 20 * 60_000,
      null,
    ],
  });
}

function buildAssetUrl(
  slug: string,
  type: "logo" | "duitnow" | "barber",
  rawHttp: string,
  len: number,
  barberId?: number
): string {
  if (rawHttp) return rawHttp;
  if (len > 0) {
    const idQs = barberId != null ? `&id=${barberId}` : "";
    return `/api/s/${slug}/asset?type=${type}${idQs}&v=${len}`;
  }
  return "";
}

export async function getShopAsset(
  slug: string,
  type: "logo" | "duitnow" | "barber",
  barberId?: number
): Promise<string> {
  const db = await getDb();
  if (type === "logo") {
    const res = await db.execute({
      sql: "SELECT logo_url as val FROM shops WHERE slug = ? LIMIT 1",
      args: [slug],
    });
    return String(res.rows[0]?.val ?? "");
  }
  if (type === "duitnow") {
    const res = await db.execute({
      sql: "SELECT duitnow_qr_url as val FROM shops WHERE slug = ? LIMIT 1",
      args: [slug],
    });
    return String(res.rows[0]?.val ?? "");
  }
  if (type === "barber" && barberId != null && Number.isFinite(barberId)) {
    const res = await db.execute({
      sql: `SELECT b.avatar_url as val
            FROM barbers b
            JOIN shops s ON s.id = b.shop_id
            WHERE s.slug = ? AND b.id = ?
            LIMIT 1`,
      args: [slug, barberId],
    });
    return String(res.rows[0]?.val ?? "");
  }
  return "";
}

async function getShopRowMetaBySlug(
  slug: string
): Promise<Record<string, unknown>> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, slug, name, tagline, youtube_url, owner_name, phone, email,
                 ssm_name, ssm_number, address, currency, default_duration_min,
                 open_hours, open_time, close_time, plan, subscription_status,
                 trial_ends_at, next_billing_at, renewal_reminded_at,
                 admin_pin, owner_pin, grace_period_min, deposit_amount,
                 voice_callout_enabled, voice_callout_voice, upsell_enabled,
                 daily_summary_enabled, daily_summary_sent_date,
                 loyalty_enabled, loyalty_stamps_required,
                 loyalty_reward_label, loyalty_discount_amount,
                 LENGTH(logo_url) as logo_len,
                 CASE WHEN logo_url LIKE 'http%' THEN logo_url ELSE '' END as logo_http,
                 LENGTH(duitnow_qr_url) as qr_len,
                 CASE WHEN duitnow_qr_url LIKE 'http%' THEN duitnow_qr_url ELSE '' END as qr_http
          FROM shops WHERE slug = ? LIMIT 1`,
    args: [slug],
  });
  const row = res.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!row) {
    throw new Error(`Shop "${slug}" not found.`);
  }
  return row;
}

export async function getShopSeoSummary(slug: string): Promise<{
  shopName: string;
  tagline: string;
  address: string;
  phone: string;
  openHours: string;
  services: { name: string; description: string; price: number }[];
} | null> {
  const db = await getDb();
  const shopRes = await db.execute({
    sql: "SELECT id, name, tagline, address, phone, open_hours FROM shops WHERE slug = ? LIMIT 1",
    args: [slug],
  });
  const row = shopRes.rows[0];
  if (!row) return null;
  const svcRes = await db.execute({
    sql: "SELECT name, description, price FROM services WHERE shop_id = ? AND is_active = 1 ORDER BY sort_order ASC, id ASC",
    args: [Number(row.id)],
  });
  return {
    shopName: String(row.name),
    tagline: String(row.tagline ?? ""),
    address: String(row.address ?? ""),
    phone: String(row.phone ?? ""),
    openHours: String(row.open_hours ?? "10:00 AM – 10:00 PM"),
    services: svcRes.rows.map((s) => ({
      name: String(s.name),
      description: String(s.description ?? ""),
      price: Number(s.price),
    })),
  };
}

async function getShopRowBySlug(
  slug: string
): Promise<Record<string, unknown>> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT * FROM shops WHERE slug = ?",
    args: [slug],
  });
  const row = res.rows[0] as unknown as Record<string, unknown> | undefined;
  if (!row) {
    throw new Error(`Shop "${slug}" not found.`);
  }
  return row;
}

function mapService(row: Record<string, unknown>): Service {
  return {
    id: Number(row.id),
    shopId: Number(row.shop_id),
    name: String(row.name),
    description: String(row.description ?? ""),
    price: Number(row.price),
    durationMin: Number(row.duration_min),
    category: String(row.category ?? "Haircut"),
    isActive: Boolean(row.is_active),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

export function normalizeBarberDutyStatus(
  val: unknown,
  isOnDutyFallback = true
): BarberDutyStatus {
  const s = String(val ?? "").toLowerCase();
  if (s === "available" || s === "busy" || s === "break" || s === "on_leave") {
    return s;
  }
  return isOnDutyFallback ? "available" : "on_leave";
}

function mapBarber(row: Record<string, unknown>): Barber {
  const dutyStatus = normalizeBarberDutyStatus(
    row.duty_status,
    Boolean(row.is_on_duty)
  );
  return {
    id: Number(row.id),
    shopId: Number(row.shop_id),
    name: String(row.name),
    specialty: String(row.specialty ?? ""),
    avatarColor: String(row.avatar_color ?? "#D4A853"),
    avatarUrl: String(row.avatar_url ?? ""),
    isOnDuty: dutyStatus !== "on_leave",
    dutyStatus,
    commissionPct: Math.min(100, Math.max(0, Number(row.commission_pct ?? 50))),
  };
}

function mapBooking(
  row: Record<string, unknown>,
  barberNameMap: Map<number, string>
): Booking {
  const barberId = row.barber_id != null ? Number(row.barber_id) : null;
  let parsedIds: number[] = [];
  try {
    parsedIds = JSON.parse(String(row.service_ids || "[]"));
  } catch {
    parsedIds = [];
  }

  return {
    id: Number(row.id),
    shopId: Number(row.shop_id),
    ticketCode: String(row.ticket_code),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone ?? ""),
    marketingOptIn:
      row.marketing_opt_in === undefined ? true : Boolean(row.marketing_opt_in),
    barberId,
    barberName: barberId
      ? barberNameMap.get(barberId) ?? "Unassigned"
      : "Any Barber",
    serviceIds: parsedIds,
    serviceNames: String(row.service_names),
    totalDurationMin: Number(row.total_duration_min),
    totalPrice: Number(row.total_price),
    bookingType: (row.booking_type
      ? String(row.booking_type)
      : "walk_in") as Booking["bookingType"],
    scheduledAt: row.scheduled_at != null ? Number(row.scheduled_at) : null,
    depositRef: String(row.deposit_ref ?? ""),
    styleNote: String(row.style_note ?? ""),
    loyaltyRewardApplied: Boolean(row.loyalty_reward_applied ?? 0),
    loyaltyDiscountAmount: Number(row.loyalty_discount_amount ?? 0),
    status: String(row.status) as BookingStatus,
    paymentStatus: (row.payment_status
      ? String(row.payment_status)
      : "unpaid") as "unpaid" | "paid",
    paymentMethod: (row.payment_method
      ? String(row.payment_method)
      : "") as Booking["paymentMethod"],
    createdAt: Number(row.created_at),
    startedAt: row.started_at != null ? Number(row.started_at) : null,
    estimatedEndAt:
      row.estimated_end_at != null ? Number(row.estimated_end_at) : null,
    completedAt: row.completed_at != null ? Number(row.completed_at) : null,
  };
}

export async function listShops(): Promise<ShopSummary[]> {
  const db = await getDb();
  const res = await db.execute(
    `SELECT s.id, s.slug, s.name,
      LENGTH(s.logo_url) as logo_len,
      CASE WHEN s.logo_url LIKE 'http%' THEN s.logo_url ELSE '' END as logo_http,
      s.address, s.ssm_number, s.email, s.phone, s.owner_name,
      s.plan, s.subscription_status, s.trial_ends_at, s.next_billing_at, s.renewal_reminded_at,
      (SELECT COUNT(*) FROM barbers b WHERE b.shop_id = s.id) as barber_count,
      (SELECT COUNT(*) FROM services sv WHERE sv.shop_id = s.id AND sv.is_active = 1) as service_count,
      (SELECT COUNT(*) FROM bookings bk WHERE bk.shop_id = s.id AND bk.status = 'waiting') as queue_count
     FROM shops s ORDER BY s.id ASC`
  );

  return res.rows.map((r) => {
    const slug = String(r.slug);
    return {
      id: Number(r.id),
      slug,
      shopName: String(r.name),
      logoUrl: buildAssetUrl(
        slug,
        "logo",
        String(r.logo_http ?? ""),
        Number(r.logo_len ?? 0)
      ),
      address: String(r.address ?? ""),
      ssmNumber: String(r.ssm_number ?? ""),
      email: String(r.email ?? ""),
      phone: String(r.phone ?? ""),
      ownerName: String(r.owner_name ?? ""),
      plan: String(r.plan),
      subscriptionStatus: String(r.subscription_status ?? "active"),
      trialEndsAt: r.trial_ends_at != null ? Number(r.trial_ends_at) : null,
      nextBillingAt:
        r.next_billing_at != null ? Number(r.next_billing_at) : null,
      renewalRemindedAt:
        r.renewal_reminded_at != null ? Number(r.renewal_reminded_at) : null,
      barberCount: Number(r.barber_count),
      serviceCount: Number(r.service_count),
      queueCount: Number(r.queue_count),
    };
  });
}

export class ShopRegistrationError extends Error {
  status: number;
  code: string;
  existingSlug?: string;

  constructor(
    message: string,
    opts: { status: number; code: string; existingSlug?: string }
  ) {
    super(message);
    this.name = "ShopRegistrationError";
    this.status = opts.status;
    this.code = opts.code;
    this.existingSlug = opts.existingSlug;
  }
}

function normalizeSsmNumber(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function assertShopActiveRow(
  slug: string,
  shopRow: Record<string, unknown>
): void {
  const reason = getShopBlockReason({
    slug,
    plan: String(shopRow.plan ?? "starter"),
    subscriptionStatus: String(shopRow.subscription_status ?? "active"),
    trialEndsAt:
      shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null,
    nextBillingAt:
      shopRow.next_billing_at != null ? Number(shopRow.next_billing_at) : null,
  });
  if (reason === "trial_expired") {
    throw new Error(
      "Your 7-day free trial has expired. Please subscribe to a package to continue using Barbers."
    );
  }
  if (reason === "subscription_pending") {
    throw new Error(
      "Your shop subscription is pending payment. Please complete checkout to activate your shop."
    );
  }
  if (reason === "subscription_expired") {
    throw new Error(
      "Your monthly subscription has expired. Please renew your package to continue using Barbers."
    );
  }
}

const RESERVED_SHOP_SLUGS = new Set([
  "admin",
  "api",
  "demo",
  "onboarding",
  "privacy",
  "terms",
  "s",
  "brand",
  "icon",
  "apple-icon",
  "favicon",
  "robots",
  "sitemap",
  "manifest",
  "login",
  "signup",
  "register",
  "pricing",
  "support",
  "help",
  "about",
  "contact",
  "blog",
  "app",
  "dashboard",
  "billing",
  "display",
  "static",
  "_next",
]);

export async function createShop(input: {
  shopName: string;
  slug: string;
  logoUrl?: string;
  ownerName?: string;
  phone?: string;
  email?: string;
  ssmName?: string;
  ssmNumber?: string;
  address?: string;
  currency?: string;
  defaultDurationMin?: number;
  openHours?: string;
  openTime?: string;
  closeTime?: string;
  plan?: "trial" | "starter" | "pro" | "enterprise";
  adminPin?: string;
  barberNames?: string[];
  termsAccepted?: boolean;
  marketingOptIn?: boolean;
}): Promise<ShopSettings> {
  const db = await getDb();
  const cleanSlug = input.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");

  if (!cleanSlug || cleanSlug.length < 2) {
    throw new Error("Shop URL slug must be at least 2 characters.");
  }
  if (RESERVED_SHOP_SLUGS.has(cleanSlug)) {
    throw new Error(
      `The URL "/${cleanSlug}" is reserved. Please choose another shop URL.`
    );
  }

  const existing = await db.execute({
    sql: "SELECT id FROM shops WHERE slug = ?",
    args: [cleanSlug],
  });
  if (existing.rows.length > 0) {
    throw new Error(`The URL "/${cleanSlug}" is already taken. Try another.`);
  }

  const defaultDur = Math.max(
    5,
    Math.round(Number(input.defaultDurationMin ?? 30))
  );
  const now = Date.now();

  const openTime = (input.openTime ?? "10:00").trim();
  const closeTime = (input.closeTime ?? "22:00").trim();
  const openHours =
    input.openHours?.trim() || formatOpenHoursRange(openTime, closeTime);

  const chosenPlan = input.plan ?? "pro";
  const isTrial = chosenPlan === "trial";
  const rawSsm = (input.ssmNumber ?? "").trim().toUpperCase();
  const normalizedSsm = normalizeSsmNumber(rawSsm);

  if (normalizedSsm) {
    const existingSsm = await db.execute({
      sql: `SELECT slug, plan, subscription_status, trial_ends_at
            FROM shops
            WHERE ssm_number != ''
              AND REPLACE(REPLACE(UPPER(TRIM(ssm_number)), '-', ''), ' ', '') = ?`,
      args: [normalizedSsm],
    });
    if (existingSsm.rows.length > 0) {
      const first = existingSsm.rows[0];
      const firstSlug = String(first.slug);
      const hasExpiredTrial = existingSsm.rows.some(
        (r) =>
          String(r.plan) === "trial" &&
          r.trial_ends_at != null &&
          Date.now() > Number(r.trial_ends_at)
      );
      if (chosenPlan === "trial") {
        throw new ShopRegistrationError(
          hasExpiredTrial
            ? `SSM ${rawSsm} is already registered and your 7-day free trial has expired. Please subscribe to a package to continue using Barbers.`
            : `SSM ${rawSsm} is already registered. Each business SSM is only eligible for one 7-day free trial — please subscribe to a package to continue using Barbers.`,
          { status: 409, code: "SSM_TRIAL_USED", existingSlug: firstSlug }
        );
      }
      if (chosenPlan === "enterprise") {
        const maxBranches = getMaxBranchesForPlan("enterprise");
        if (existingSsm.rows.length >= maxBranches) {
          throw new ShopRegistrationError(
            `SSM ${rawSsm} already reached the maximum of ${maxBranches} branches on Enterprise.`,
            { status: 409, code: "SSM_BRANCH_LIMIT", existingSlug: firstSlug }
          );
        }
      } else {
        throw new ShopRegistrationError(
          `SSM ${rawSsm} is already registered (/${firstSlug}). Please subscribe or upgrade on your existing account, or choose Enterprise for up to 5 branches.`,
          {
            status: 409,
            code: "SSM_ALREADY_REGISTERED",
            existingSlug: firstSlug,
          }
        );
      }
    }
  } else if (chosenPlan === "trial") {
    const cleanEmail = (input.email ?? "").trim().toLowerCase();
    const cleanPhone = normalizePhoneDigits(input.phone ?? "");
    if (cleanEmail || cleanPhone.length >= 8) {
      const existingTrial = await db.execute({
        sql: `SELECT slug, trial_ends_at FROM shops
              WHERE plan = 'trial'
                AND ((? != '' AND LOWER(email) = ?)
                  OR (? != '' AND REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?))
              LIMIT 1`,
        args: [cleanEmail, cleanEmail, cleanPhone, cleanPhone],
      });
      if (existingTrial.rows.length > 0) {
        const row = existingTrial.rows[0];
        const expired =
          row.trial_ends_at != null && Date.now() > Number(row.trial_ends_at);
        throw new ShopRegistrationError(
          expired
            ? "This phone/email already used a 7-day free trial and it has expired. Please subscribe to a package to continue using Barbers."
            : "This phone/email is already registered for a 7-day free trial. Please subscribe to a package to continue using Barbers.",
          {
            status: 409,
            code: "SSM_TRIAL_USED",
            existingSlug: String(row.slug),
          }
        );
      }
    }
  }

  let subStatus = isTrial ? "active" : "pending";
  let inheritedNextBillingAt: number | null = null;
  const trialEndsAt = isTrial ? now + 7 * 86_400_000 : null;

  if (normalizedSsm && chosenPlan === "enterprise") {
    const activeEntRes = await db.execute({
      sql: `SELECT next_billing_at
            FROM shops
            WHERE ssm_number != ''
              AND REPLACE(REPLACE(UPPER(TRIM(ssm_number)), '-', ''), ' ', '') = ?
              AND plan = 'enterprise'
              AND subscription_status = 'active'
            ORDER BY id ASC
            LIMIT 1`,
      args: [normalizedSsm],
    });
    if (activeEntRes.rows.length > 0) {
      const nb =
        activeEntRes.rows[0].next_billing_at != null
          ? Number(activeEntRes.rows[0].next_billing_at)
          : null;
      if (nb == null || nb > now) {
        subStatus = "active";
        inheritedNextBillingAt = nb;
      }
    }
  }

  const res = await db.execute({
    sql: `INSERT INTO shops (
      slug, name, tagline, logo_url, owner_name, phone, email, ssm_name, ssm_number, address,
      currency, default_duration_min, open_hours, open_time, close_time, plan, subscription_status, trial_ends_at, next_billing_at, admin_pin, terms_accepted_at, owner_marketing_opt_in, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      cleanSlug,
      input.shopName.trim(),
      "Scan QR, pick your service & barber — zero counter wait.",
      (input.logoUrl ?? "").trim(),
      (input.ownerName ?? "").trim(),
      (input.phone ?? "").trim(),
      (input.email ?? "").trim(),
      (input.ssmName ?? "").trim(),
      (input.ssmNumber ?? "").trim(),
      (input.address ?? "").trim(),
      (input.currency ?? "RM").trim(),
      defaultDur,
      openHours,
      openTime,
      closeTime,
      chosenPlan,
      subStatus,
      trialEndsAt,
      inheritedNextBillingAt,
      (input.adminPin ?? "1234").trim(),
      input.termsAccepted ? now : null,
      input.marketingOptIn ? 1 : 0,
      now,
    ],
  });

  const shopId = Number(res.lastInsertRowid);
  await seedDefaultServicesForShop(db, shopId, defaultDur);

  const rawBarbersToCreate =
    input.barberNames && input.barberNames.length > 0
      ? input.barberNames.map((n) => n.trim()).filter(Boolean)
      : ["Barber 1", "Barber 2"];
  const barbersToCreate = rawBarbersToCreate.slice(0, getMaxBarbers(chosenPlan));

  const colors = ["#D4A853", "#38BDF8", "#A78BFA", "#34D399", "#FB7185"];
  for (let i = 0; i < barbersToCreate.length; i++) {
    await db.execute({
      sql: "INSERT INTO barbers (shop_id, name, specialty, avatar_color, is_on_duty) VALUES (?, ?, 'Master Barber', ?, 1)",
      args: [shopId, barbersToCreate[i], colors[i % colors.length]],
    });
  }

  return (await getShopState(cleanSlug)).settings;
}

export async function getBranchesBySsm(
  ssmNumber: string
): Promise<EnterpriseBranchSummary[]> {
  const normalized = normalizeSsmNumber(ssmNumber);
  if (!normalized) return [];
  const db = await getDb();
  const now = Date.now();
  const mytOffsetMs = 8 * 60 * 60 * 1000;
  const mytNow = new Date(now + mytOffsetMs);
  const startOfDayMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), mytNow.getUTCDate()) -
    mytOffsetMs;
  const startOfMonthMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), 1) - mytOffsetMs;

  const res = await db.execute({
    sql: `SELECT s.id, s.slug, s.name, s.address, s.open_hours,
            (SELECT COUNT(*) FROM barbers b WHERE b.shop_id = s.id) as barber_count,
            (SELECT COUNT(*) FROM bookings q WHERE q.shop_id = s.id AND q.status = 'waiting') as queue_count,
            (SELECT COALESCE(SUM(t.total_price), 0) FROM bookings t WHERE t.shop_id = s.id AND t.payment_status = 'paid' AND t.completed_at >= ?) as today_rev,
            (SELECT COUNT(*) FROM bookings t2 WHERE t2.shop_id = s.id AND t2.payment_status = 'paid' AND t2.completed_at >= ?) as today_cnt,
            (SELECT COALESCE(SUM(m.total_price), 0) FROM bookings m WHERE m.shop_id = s.id AND m.payment_status = 'paid' AND m.completed_at >= ?) as month_rev,
            (SELECT COUNT(*) FROM bookings m2 WHERE m2.shop_id = s.id AND m2.payment_status = 'paid' AND m2.completed_at >= ?) as month_cnt
          FROM shops s
          WHERE s.ssm_number != ''
            AND REPLACE(REPLACE(UPPER(TRIM(s.ssm_number)), '-', ''), ' ', '') = ?
          ORDER BY s.id ASC`,
    args: [startOfDayMs, startOfDayMs, startOfMonthMs, startOfMonthMs, normalized],
  });

  return res.rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    shopName: String(r.name),
    address: String(r.address ?? ""),
    openHours: String(r.open_hours ?? "10:00 AM – 10:00 PM"),
    barberCount: Number(r.barber_count ?? 0),
    queueCount: Number(r.queue_count ?? 0),
    todayRevenue: Number(r.today_rev ?? 0),
    todayPaidCount: Number(r.today_cnt ?? 0),
    monthRevenue: Number(r.month_rev ?? 0),
    monthPaidCount: Number(r.month_cnt ?? 0),
  }));
}

export async function createEnterpriseBranch(
  parentSlug: string,
  input: {
    shopName: string;
    slug: string;
    address: string;
    phone?: string;
    openTime?: string;
    closeTime?: string;
    barberNames?: string[];
  }
): Promise<ShopSettings> {
  const db = await getDb();
  const parentRow = await getShopRowBySlug(parentSlug);
  assertShopActiveRow(parentSlug, parentRow as unknown as Record<string, unknown>);

  if (
    String(parentRow.plan) !== "enterprise" ||
    String(parentRow.subscription_status) !== "active"
  ) {
    throw new Error("Adding branches requires an active Enterprise plan.");
  }

  const parentSsm = String(parentRow.ssm_number ?? "").trim().toUpperCase();
  const normalizedSsm = normalizeSsmNumber(parentSsm);
  if (!normalizedSsm) {
    throw new Error(
      "Please set your shop's SSM registration number before adding branches."
    );
  }

  const existingBranches = await db.execute({
    sql: `SELECT id FROM shops
          WHERE ssm_number != ''
            AND REPLACE(REPLACE(UPPER(TRIM(ssm_number)), '-', ''), ' ', '') = ?`,
    args: [normalizedSsm],
  });
  const maxBranches = getMaxBranchesForPlan("enterprise");
  if (existingBranches.rows.length >= maxBranches) {
    throw new Error(
      `Enterprise plan supports up to ${maxBranches} branches per SSM registration.`
    );
  }

  const cleanSlug = input.slug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "");
  if (!cleanSlug || cleanSlug.length < 2) {
    throw new Error("Branch URL slug must be at least 2 characters.");
  }
  if (RESERVED_SHOP_SLUGS.has(cleanSlug)) {
    throw new Error(
      `The URL "/${cleanSlug}" is reserved. Please choose another shop URL.`
    );
  }
  const slugCheck = await db.execute({
    sql: "SELECT id FROM shops WHERE slug = ?",
    args: [cleanSlug],
  });
  if (slugCheck.rows.length > 0) {
    throw new Error(`The URL "/${cleanSlug}" is already taken. Try another.`);
  }

  const openTime = (input.openTime?.trim() || String(parentRow.open_time ?? "10:00"));
  const closeTime = (input.closeTime?.trim() || String(parentRow.close_time ?? "22:00"));
  const openHours = formatOpenHoursRange(openTime, closeTime);
  const defaultDur = Math.max(
    5,
    Math.round(Number(parentRow.default_duration_min ?? 30))
  );
  const now = Date.now();

  const res = await db.execute({
    sql: `INSERT INTO shops (
      slug, name, tagline, logo_url, duitnow_qr_url, owner_name, phone, email,
      ssm_name, ssm_number, address, currency, default_duration_min,
      open_hours, open_time, close_time, plan, subscription_status,
      next_billing_at, admin_pin, owner_pin, grace_period_min,
      voice_callout_enabled, upsell_enabled, daily_summary_enabled, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'enterprise', 'active', ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      cleanSlug,
      input.shopName.trim(),
      String(
        parentRow.tagline ??
          "Scan QR, pick your service & barber — zero counter wait."
      ),
      String(parentRow.logo_url ?? ""),
      String(parentRow.duitnow_qr_url ?? ""),
      String(parentRow.owner_name ?? ""),
      input.phone?.trim() || String(parentRow.phone ?? ""),
      String(parentRow.email ?? ""),
      String(parentRow.ssm_name ?? ""),
      parentSsm,
      input.address.trim(),
      String(parentRow.currency ?? "RM"),
      defaultDur,
      openHours,
      openTime,
      closeTime,
      parentRow.next_billing_at != null ? Number(parentRow.next_billing_at) : null,
      String(parentRow.admin_pin ?? "1234"),
      String(parentRow.owner_pin ?? "0000"),
      Number(parentRow.grace_period_min ?? 15),
      Number(parentRow.voice_callout_enabled ?? 0),
      Number(parentRow.upsell_enabled ?? 0),
      Number(parentRow.daily_summary_enabled ?? 0),
      now,
    ],
  });

  const shopId = Number(res.lastInsertRowid);
  await seedDefaultServicesForShop(db, shopId, defaultDur);

  const barbersToCreate =
    input.barberNames && input.barberNames.length > 0
      ? input.barberNames.map((n) => n.trim()).filter(Boolean)
      : ["Barber 1", "Barber 2"];
  const colors = ["#D4A853", "#38BDF8", "#A78BFA", "#34D399", "#FB7185"];
  for (let i = 0; i < barbersToCreate.length; i++) {
    await db.execute({
      sql: "INSERT INTO barbers (shop_id, name, specialty, avatar_color, is_on_duty) VALUES (?, ?, 'Master Barber', ?, 1)",
      args: [shopId, barbersToCreate[i], colors[i % colors.length]],
    });
  }

  return (await getShopState(cleanSlug)).settings;
}

function formatHourRangeMyt(startHour: number): string {
  const fmt = (h: number) => {
    const wrapped = ((h % 24) + 24) % 24;
    const suffix = wrapped >= 12 ? "PM" : "AM";
    const h12 = wrapped % 12 === 0 ? 12 : wrapped % 12;
    return `${h12}:00 ${suffix}`;
  };
  return `${fmt(startHour)} – ${fmt(startHour + 2)}`;
}

async function computePeakAdvisor(
  db: Client,
  shopId: number,
  openTime: string,
  closeTime: string,
  liveQueueLen: number,
  availableBarbersCount: number,
  now: number
): Promise<ShopState["peakAdvisor"]> {
  const sixtyDaysAgo = now - 60 * 86_400_000;
  const res = await db.execute({
    sql: `SELECT created_at FROM bookings
          WHERE shop_id = ? AND created_at >= ? AND status IN ('completed', 'in_progress', 'waiting')`,
    args: [shopId, sixtyDaysAgo],
  });
  const sampleSize = res.rows.length;
  const openH = Math.max(6, Math.min(22, Number(openTime.split(":")[0]) || 10));
  const closeH = Math.max(openH + 2, Math.min(24, Number(closeTime.split(":")[0]) || 22));
  const hourCounts = new Map<number, number>();
  for (let h = openH; h < closeH; h++) {
    hourCounts.set(h, 0);
  }
  for (const r of res.rows) {
    const created = Number(r.created_at ?? 0);
    if (!created) continue;
    const mytHour = new Date(created + 8 * 3_600_000).getUTCHours();
    if (mytHour >= openH && mytHour < closeH) {
      hourCounts.set(mytHour, (hourCounts.get(mytHour) ?? 0) + 1);
    }
  }

  let bestPeakStart = Math.min(closeH - 2, Math.max(openH, 17));
  let bestQuietStart = openH;
  if (sampleSize >= 5) {
    let maxPair = -1;
    let minPair = Infinity;
    for (let h = openH; h <= closeH - 2; h++) {
      const pairCount = (hourCounts.get(h) ?? 0) + (hourCounts.get(h + 1) ?? 0);
      if (pairCount > maxPair) {
        maxPair = pairCount;
        bestPeakStart = h;
      }
      if (pairCount < minPair) {
        minPair = pairCount;
        bestQuietStart = h;
      }
    }
  }

  const currentMytHour = new Date(now + 8 * 3_600_000).getUTCHours();
  const inPeakWindow =
    sampleSize >= 5 &&
    currentMytHour >= bestPeakStart &&
    currentMytHour < bestPeakStart + 2;
  const highLiveQueue = liveQueueLen >= Math.max(3, availableBarbersCount * 2);

  return {
    quietHoursLabel: formatHourRangeMyt(bestQuietStart),
    peakHoursLabel: formatHourRangeMyt(bestPeakStart),
    isPeakNow: inPeakWindow || highLiveQueue,
    sampleSize,
  };
}

export async function getShopState(slug: string): Promise<ShopState> {
  const db = await getDb();
  const now = Date.now();
  const shopRow = await getShopRowMetaBySlug(slug);
  const shopId = Number(shopRow.id);

  const settings: ShopSettings = {
    id: shopId,
    slug: String(shopRow.slug),
    shopName: String(shopRow.name),
    tagline: String(shopRow.tagline),
    logoUrl: buildAssetUrl(
      slug,
      "logo",
      String(shopRow.logo_http ?? ""),
      Number(shopRow.logo_len ?? 0)
    ),
    duitnowQrUrl: buildAssetUrl(
      slug,
      "duitnow",
      String(shopRow.qr_http ?? ""),
      Number(shopRow.qr_len ?? 0)
    ),
    youtubeUrl: String(
      shopRow.youtube_url || "https://www.youtube.com/watch?v=Dx5qFachd3A"
    ),
    ownerName: String(shopRow.owner_name ?? ""),
    phone: String(shopRow.phone ?? ""),
    email: String(shopRow.email ?? ""),
    ssmName: String(shopRow.ssm_name ?? ""),
    ssmNumber: String(shopRow.ssm_number ?? ""),
    address: String(shopRow.address ?? ""),
    currency: String(shopRow.currency),
    defaultDurationMin: Number(shopRow.default_duration_min),
    openHours: String(shopRow.open_hours),
    openTime: String(shopRow.open_time ?? "10:00"),
    closeTime: String(shopRow.close_time ?? "22:00"),
    plan: String(shopRow.plan) as ShopSettings["plan"],
    subscriptionStatus: (shopRow.subscription_status
      ? String(shopRow.subscription_status)
      : "active") as "pending" | "active",
    trialEndsAt:
      shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null,
    nextBillingAt:
      shopRow.next_billing_at != null ? Number(shopRow.next_billing_at) : null,
    renewalRemindedAt:
      shopRow.renewal_reminded_at != null
        ? Number(shopRow.renewal_reminded_at)
        : null,
    adminPin: String(shopRow.admin_pin),
    ownerPin: String(shopRow.owner_pin ?? "0000"),
    gracePeriodMin: Number(shopRow.grace_period_min ?? 15),
    depositAmount: Number(shopRow.deposit_amount ?? 0),
    voiceCalloutEnabled: Boolean(shopRow.voice_callout_enabled ?? 0),
    voiceCalloutVoice: String(shopRow.voice_callout_voice ?? ""),
    upsellEnabled: Boolean(shopRow.upsell_enabled ?? 0),
    dailySummaryEnabled: Boolean(shopRow.daily_summary_enabled ?? 0),
    dailySummarySentDate: shopRow.daily_summary_sent_date
      ? String(shopRow.daily_summary_sent_date)
      : null,
    loyaltyEnabled: Boolean(shopRow.loyalty_enabled ?? 0),
    loyaltyStampsRequired: Math.max(
      2,
      Number(shopRow.loyalty_stamps_required ?? 5)
    ),
    loyaltyRewardLabel: String(
      shopRow.loyalty_reward_label || "RM 10 Off Your Next Cut"
    ),
    loyaltyDiscountAmount: Math.max(
      0,
      Number(shopRow.loyalty_discount_amount ?? 10)
    ),
  };

  const mytOffsetMs = 8 * 60 * 60 * 1000;
  const mytNow = new Date(now + mytOffsetMs);
  const startOfDayMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), mytNow.getUTCDate()) -
    mytOffsetMs;
  const startOfMonthMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), 1) - mytOffsetMs;

  const ninetyDaysAgoMs = now - 90 * 86_400_000;

  const [
    serviceRes,
    upsellRes,
    barberRes,
    activeRes,
    completedRes,
    paceSamplesRes,
    statusLogsRes,
    revSummaryRes,
    barberRevRes,
    custRes,
    notifRes,
  ] = await Promise.all([
    db.execute({
      sql: "SELECT * FROM services WHERE shop_id = ? ORDER BY sort_order ASC, id ASC",
      args: [shopId],
    }),
    db.execute({
      sql: "SELECT * FROM service_upsells WHERE shop_id = ? ORDER BY sort_order ASC, id ASC",
      args: [shopId],
    }),
    db.execute({
      sql: `SELECT id, shop_id, name, specialty, avatar_color, is_on_duty, duty_status,
                   commission_pct,
                   LENGTH(avatar_url) as avatar_len,
                   CASE WHEN avatar_url LIKE 'http%' THEN avatar_url ELSE '' END as avatar_http
            FROM barbers WHERE shop_id = ? ORDER BY id ASC`,
      args: [shopId],
    }),
    db.execute({
      sql: "SELECT * FROM bookings WHERE shop_id = ? AND status IN ('waiting', 'in_progress') ORDER BY created_at ASC",
      args: [shopId],
    }),
    db.execute({
      sql: "SELECT * FROM bookings WHERE shop_id = ? AND status = 'completed' ORDER BY completed_at DESC LIMIT 8",
      args: [shopId],
    }),
    db.execute({
      sql: `SELECT barber_id, service_ids, total_duration_min, started_at, completed_at
            FROM bookings
            WHERE shop_id = ?
              AND status = 'completed'
              AND barber_id IS NOT NULL
              AND started_at IS NOT NULL
              AND completed_at IS NOT NULL
              AND completed_at > started_at
            ORDER BY completed_at DESC
            LIMIT 250`,
      args: [shopId],
    }),
    db.execute({
      sql: `SELECT barber_id, status, started_at, ended_at
            FROM barber_status_logs
            WHERE shop_id = ? AND (ended_at IS NULL OR started_at >= ?)
            ORDER BY started_at ASC`,
      args: [shopId, ninetyDaysAgoMs],
    }),
    db.execute({
      sql: `SELECT
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN total_price ELSE 0 END), 0) as today_rev,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'cash' THEN total_price ELSE 0 END), 0) as today_cash,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'duitnow_qr' THEN total_price ELSE 0 END), 0) as today_qr,
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END), 0) as today_cnt,
              COALESCE(SUM(total_price), 0) as month_rev,
              COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total_price ELSE 0 END), 0) as month_cash,
              COALESCE(SUM(CASE WHEN payment_method = 'duitnow_qr' THEN total_price ELSE 0 END), 0) as month_qr,
              COUNT(*) as month_cnt
            FROM bookings
            WHERE shop_id = ? AND payment_status = 'paid' AND completed_at >= ?`,
      args: [
        startOfDayMs,
        startOfDayMs,
        startOfDayMs,
        startOfDayMs,
        shopId,
        startOfMonthMs,
      ],
    }),
    db.execute({
      sql: `SELECT
              barber_id,
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN total_price ELSE 0 END), 0) as today_rev,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'cash' THEN total_price ELSE 0 END), 0) as today_cash,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'duitnow_qr' THEN total_price ELSE 0 END), 0) as today_qr,
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END), 0) as today_cuts,
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN total_price ELSE 0 END), 0) as month_rev,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'cash' THEN total_price ELSE 0 END), 0) as month_cash,
              COALESCE(SUM(CASE WHEN completed_at >= ? AND payment_method = 'duitnow_qr' THEN total_price ELSE 0 END), 0) as month_qr,
              COALESCE(SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END), 0) as month_cuts,
              COALESCE(SUM(total_price), 0) as all_rev,
              COUNT(*) as all_cuts
            FROM bookings
            WHERE shop_id = ? AND payment_status = 'paid' AND barber_id IS NOT NULL
            GROUP BY barber_id`,
      args: [
        startOfDayMs,
        startOfDayMs,
        startOfDayMs,
        startOfDayMs,
        startOfMonthMs,
        startOfMonthMs,
        startOfMonthMs,
        startOfMonthMs,
        shopId,
      ],
    }),
    db.execute({
      sql: "SELECT * FROM customers WHERE shop_id = ? ORDER BY last_visit_at DESC LIMIT 100",
      args: [shopId],
    }),
    db.execute({
      sql: "SELECT * FROM notifications_log WHERE shop_id = ? ORDER BY created_at DESC LIMIT 30",
      args: [shopId],
    }),
  ]);

  const services = serviceRes.rows.map((r) =>
    mapService(r as unknown as Record<string, unknown>)
  );

  const upsells: ServiceUpsell[] = upsellRes.rows.map((r) => ({
    id: Number(r.id),
    shopId: Number(r.shop_id),
    name: String(r.name),
    pitch: String(r.pitch ?? ""),
    price: Number(r.price),
    durationMin: Number(r.duration_min ?? 10),
    triggerCategory: String(r.trigger_category ?? "All"),
    isActive: Boolean(r.is_active),
    sortOrder: Number(r.sort_order ?? 0),
  }));

  const rawBarbers = barberRes.rows.map((r) => {
    const row = r as unknown as Record<string, unknown>;
    const mapped = mapBarber(row);
    mapped.avatarUrl = buildAssetUrl(
      slug,
      "barber",
      String(row.avatar_http ?? ""),
      Number(row.avatar_len ?? 0),
      mapped.id
    );
    return mapped;
  });
  const barberNameMap = new Map(rawBarbers.map((b) => [b.id, b.name]));

  const allOpenBookings = activeRes.rows.map((r) =>
    mapBooking(r as unknown as Record<string, unknown>, barberNameMap)
  );

  const activeJobs = allOpenBookings.filter((b) => b.status === "in_progress");
  const queue = allOpenBookings.filter(
    (b) => b.status === "waiting" && b.bookingType === "walk_in"
  );
  const preBookings = allOpenBookings
    .filter((b) => b.status === "waiting" && b.bookingType === "pre_book")
    .sort(
      (a, b) => (a.scheduledAt ?? a.createdAt) - (b.scheduledAt ?? b.createdAt)
    );

  const recentCompleted = completedRes.rows.map((r) =>
    mapBooking(r as unknown as Record<string, unknown>, barberNameMap)
  );

  const paceSamples: CompletedCutSample[] = paceSamplesRes.rows.map((r) => ({
    barberId: Number(r.barber_id),
    serviceIds: parseServiceIds(r.service_ids),
    plannedMin: Number(r.total_duration_min || 30),
    startedAt: Number(r.started_at),
    completedAt: Number(r.completed_at),
  }));
  const paceProfile = buildPaceProfile(paceSamples, now);

  const initialBarbers: BarberWithStatus[] = rawBarbers.map((barber) => {
    const currentJob =
      activeJobs.find((job) => job.barberId === barber.id) ?? null;
    const paceSummary = paceProfile.barbers.get(barber.id);
    let effectiveEndAt = currentJob?.estimatedEndAt ?? null;
    if (currentJob && currentJob.startedAt) {
      const predictedActiveMin = predictBookingDurationMin(
        currentJob.totalDurationMin,
        barber.id,
        currentJob.serviceIds,
        paceProfile
      );
      effectiveEndAt = currentJob.startedAt + predictedActiveMin * 60_000;
    }
    const remainingMin =
      currentJob && effectiveEndAt
        ? Math.max(1, Math.ceil((effectiveEndAt - now) / 60_000))
        : 0;
    const waitingForBarber = queue.filter((q) => q.barberId === barber.id);
    const queuedDuration = waitingForBarber.reduce(
      (sum, q) =>
        sum +
        predictBookingDurationMin(
          q.totalDurationMin,
          barber.id,
          q.serviceIds,
          paceProfile
        ),
      0
    );

    return {
      ...barber,
      isBusy: currentJob !== null || barber.dutyStatus === "busy",
      currentJob,
      remainingMin,
      waitingCount: waitingForBarber.length,
      estimatedWaitMin: remainingMin + queuedDuration,
      paceFactor: paceSummary?.paceFactor ?? paceProfile.shopPaceFactor,
      avgCutMin: paceSummary?.avgActualMin ?? null,
      learnedCutsCount: paceSummary?.sampleCount ?? 0,
    };
  });

  const simResult = simulateQueueWaitTimes({
    barbers: initialBarbers,
    queue,
    defaultDurationMin: settings.defaultDurationMin,
    paceProfile,
  });

  const queueWithEta: Booking[] = queue.map((ticket) => {
    const est = simResult.ticketWaitMap.get(ticket.id);
    if (!est) return ticket;
    return {
      ...ticket,
      estimatedWaitMin: est.estimatedWaitMin,
      predictedDurationMin: est.predictedDurationMin,
    };
  });

  const barbers: BarberWithStatus[] = initialBarbers.map((barber) => ({
    ...barber,
    estimatedWaitMin:
      simResult.barberWaitMap.get(barber.id) ?? barber.estimatedWaitMin,
  }));

  const statusLogs: BarberStatusLogSample[] = statusLogsRes.rows.map((r) => ({
    barberId: Number(r.barber_id),
    status: normalizeBarberDutyStatus(r.status),
    startedAt: Number(r.started_at),
    endedAt: r.ended_at != null ? Number(r.ended_at) : null,
  }));

  const barberProgress = buildBarberProgressReports({
    barbers,
    samples: paceSamples,
    statusLogs,
    now,
    startOfDayMs,
  });

  const revSummaryRow = revSummaryRes.rows[0];
  const barberRevMap = new Map<number, Record<string, unknown>>();
  for (const row of barberRevRes.rows) {
    barberRevMap.set(Number(row.barber_id), row as unknown as Record<string, unknown>);
  }

  const barberStats: BarberRevenueStat[] = rawBarbers
    .map((b) => {
      const r = barberRevMap.get(b.id);
      const pct = Math.min(100, Math.max(0, Number(b.commissionPct ?? 50)));
      const todayRev = Number(r?.today_rev ?? 0);
      const monthRev = Number(r?.month_rev ?? 0);
      const todayCommission = Math.round(todayRev * pct) / 100;
      const monthCommission = Math.round(monthRev * pct) / 100;
      return {
        barberId: b.id,
        barberName: b.name,
        specialty: b.specialty,
        avatarUrl: b.avatarUrl,
        commissionPct: pct,
        todayRevenue: todayRev,
        todayCashRevenue: Number(r?.today_cash ?? 0),
        todayQrRevenue: Number(r?.today_qr ?? 0),
        todayCommissionAmount: todayCommission,
        todayShopNetAmount: Math.max(0, todayRev - todayCommission),
        todayCuts: Number(r?.today_cuts ?? 0),
        monthRevenue: monthRev,
        monthCashRevenue: Number(r?.month_cash ?? 0),
        monthQrRevenue: Number(r?.month_qr ?? 0),
        monthCommissionAmount: monthCommission,
        monthShopNetAmount: Math.max(0, monthRev - monthCommission),
        monthCuts: Number(r?.month_cuts ?? 0),
        allTimeRevenue: Number(r?.all_rev ?? 0),
        allTimeCuts: Number(r?.all_cuts ?? 0),
      };
    })
    .sort(
      (a, b) =>
        b.monthRevenue - a.monthRevenue ||
        b.todayRevenue - a.todayRevenue ||
        b.allTimeRevenue - a.allTimeRevenue
    );

  const customers = custRes.rows.map((c) => ({
    id: Number(c.id),
    shopId: Number(c.shop_id),
    name: String(c.name),
    phone: String(c.phone),
    marketingOptIn: Boolean(c.marketing_opt_in),
    visitsCount: Number(c.visits_count),
    noShowCount: Number(c.no_show_count ?? 0),
    totalSpent: Number(c.total_spent),
    lastVisitAt: Number(c.last_visit_at),
    loyaltyStamps: Number(c.loyalty_stamps ?? 0),
    loyaltyRedeemedCount: Number(c.loyalty_redeemed_count ?? 0),
  }));

  const notifications = notifRes.rows.map((n) => ({
    id: Number(n.id),
    shopId: Number(n.shop_id),
    customerName: String(n.customer_name),
    customerPhone: String(n.customer_phone),
    channel: String(n.channel) as NotificationLog["channel"],
    eventType: String(n.event_type) as NotificationLog["eventType"],
    message: String(n.message),
    status: String(n.status) as NotificationLog["status"],
    createdAt: Number(n.created_at),
  }));

  const branches =
    settings.plan === "enterprise" && settings.ssmNumber
      ? await getBranchesBySsm(settings.ssmNumber)
      : [];

  const availableBarbersCount = barbers.filter(
    (b) => b.isOnDuty && b.dutyStatus === "available" && !b.isBusy
  ).length;
  const peakAdvisor = await computePeakAdvisor(
    db,
    shopId,
    settings.openTime,
    settings.closeTime,
    queueWithEta.length,
    availableBarbersCount,
    now
  );

  return {
    settings,
    services,
    upsells,
    branches,
    barbers,
    queue: queueWithEta,
    preBookings,
    activeJobs,
    recentCompleted,
    customers,
    notifications,
    todayRevenue: Number(revSummaryRow?.today_rev ?? 0),
    todayCashRevenue: Number(revSummaryRow?.today_cash ?? 0),
    learnedNewWalkInWaitMin: simResult.newWalkInWaitMin,
    learnedSamplesTotal: paceProfile.totalSamples,
    barberProgress,
    peakAdvisor,
    todayQrRevenue: Number(revSummaryRow?.today_qr ?? 0),
    todayPaidCount: Number(revSummaryRow?.today_cnt ?? 0),
    monthRevenue: Number(revSummaryRow?.month_rev ?? 0),
    monthCashRevenue: Number(revSummaryRow?.month_cash ?? 0),
    monthQrRevenue: Number(revSummaryRow?.month_qr ?? 0),
    monthPaidCount: Number(revSummaryRow?.month_cnt ?? 0),
    barberStats,
    serverTime: now,
  };
}

export async function createBooking(
  slug: string,
  input: {
    customerName: string;
    customerPhone: string;
    marketingOptIn?: boolean;
    barberId: number | null;
    serviceIds: number[];
    upsellIds?: number[];
    bookingType?: "walk_in" | "pre_book";
    scheduledAt?: number | null;
    depositRef?: string;
    styleNote?: string;
    redeemLoyalty?: boolean;
    staffAssisted?: boolean;
  }
): Promise<Booking> {
  const db = await getDb();
  const state = await getShopState(slug);
  const shopId = state.settings.id;

  const blockReason = getShopBlockReason(state.settings);
  if (blockReason === "trial_expired") {
    throw new Error(
      "Your 7-day free trial has expired. Please subscribe to a package to continue using Barbers."
    );
  }
  if (blockReason === "subscription_pending") {
    throw new Error(
      "Your shop subscription is pending payment. Please complete checkout to activate your shop."
    );
  }
  if (blockReason === "subscription_expired") {
    throw new Error(
      "Your monthly subscription has expired. Please renew your package to continue using Barbers."
    );
  }

  const isPreBook = input.bookingType === "pre_book";
  if (isPreBook) {
    if (!hasProFeatures(state.settings.plan, state.settings.trialEndsAt)) {
      throw new Error(
        "Advance Pre-Booking is available on Pro plan. Upgrade to unlock future time slots."
      );
    }
    if (!input.scheduledAt || !isWithinWorkingHours(state.settings.openTime, state.settings.closeTime, input.scheduledAt)) {
      throw new Error(
        `Selected slot is outside working hours (${state.settings.openHours}).`
      );
    }
  } else {
    if (
      !input.staffAssisted &&
      !isWithinWorkingHours(state.settings.openTime, state.settings.closeTime, Date.now())
    ) {
      throw new Error(
        `Shop is currently closed (${state.settings.openHours}). Walk-in check-in is closed; you can pre-book a future slot.`
      );
    }
  }

  const selectedServices = state.services.filter(
    (s) => s.isActive && input.serviceIds.includes(s.id)
  );
  if (selectedServices.length === 0) {
    throw new Error("Please select at least one active service.");
  }

  const selectedUpsells =
    hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
    state.settings.upsellEnabled &&
    Array.isArray(input.upsellIds) &&
    input.upsellIds.length > 0
      ? (state.upsells ?? []).filter(
          (u) => u.isActive && input.upsellIds!.includes(u.id)
        )
      : [];

  const totalDurationMin =
    selectedServices.reduce((sum, s) => sum + s.durationMin, 0) +
    selectedUpsells.reduce((sum, u) => sum + u.durationMin, 0);
  const totalPrice =
    selectedServices.reduce((sum, s) => sum + s.price, 0) +
    selectedUpsells.reduce((sum, u) => sum + u.price, 0);
  const serviceNames = [
    ...selectedServices.map((s) => s.name),
    ...selectedUpsells.map((u) => u.name),
  ].join(" + ");

  let assignedBarberId = input.barberId;
  if (isPreBook && input.scheduledAt) {
    const conflictRes = await db.execute({
      sql: `SELECT id, barber_id, scheduled_at, total_duration_min
            FROM bookings
            WHERE shop_id = ?
              AND booking_type = 'pre_book'
              AND status IN ('waiting', 'in_progress')
              AND scheduled_at IS NOT NULL`,
      args: [shopId],
    });
    const newStart = input.scheduledAt;
    const newEnd = newStart + Math.max(15, totalDurationMin) * 60_000;
    const busyBarberIds = new Set<number>();
    for (const row of conflictRes.rows) {
      const bId = row.barber_id != null ? Number(row.barber_id) : null;
      if (bId == null) continue;
      const bStart = Number(row.scheduled_at);
      const bDur = Math.max(15, Number(row.total_duration_min ?? 30));
      const bEnd = bStart + bDur * 60_000;
      if (bStart < newEnd && newStart < bEnd) {
        busyBarberIds.add(bId);
      }
    }

    if (assignedBarberId !== null) {
      if (busyBarberIds.has(assignedBarberId)) {
        const barberName =
          state.barbers.find((b) => b.id === assignedBarberId)?.name ??
          "This barber";
        const when = new Date(newStart).toLocaleString("en-MY", {
          dateStyle: "medium",
          timeStyle: "short",
        });
        throw new Error(
          `${barberName} is already booked for that slot (${when}). Please choose another time or barber.`
        );
      }
    } else {
      const onDuty = state.barbers.filter((b) => b.isOnDuty);
      const freeBarbers = onDuty.filter((b) => !busyBarberIds.has(b.id));
      if (onDuty.length > 0 && freeBarbers.length === 0) {
        throw new Error(
          "All barbers are already booked at this time slot. Please pick another time."
        );
      }
      if (freeBarbers.length > 0) {
        freeBarbers.sort(
          (a, b) => a.estimatedWaitMin - b.estimatedWaitMin || a.id - b.id
        );
        assignedBarberId = freeBarbers[0].id;
      }
    }
  }
  // For walk-in "First Available" (assignedBarberId === null), keep barber_id NULL
  // so the ticket sits in the shared pool and clears strictly by queue order to whichever barber frees up first.

  const countRes = await db.execute({
    sql: "SELECT COUNT(*) as cnt FROM bookings WHERE shop_id = ?",
    args: [shopId],
  });
  const nextNum = Number(countRes.rows[0]?.cnt ?? 0) + 1;
  const ticketCode = `A${String(nextNum).padStart(2, "0")}`;
  const now = Date.now();

  const optIn = input.marketingOptIn !== false ? 1 : 0;
  const cleanPhone = input.customerPhone.trim();
  const bookingType = input.bookingType === "pre_book" ? "pre_book" : "walk_in";
  const scheduledAt =
    bookingType === "pre_book" ? input.scheduledAt ?? null : null;
  const depositRef = (input.depositRef ?? "").trim();
  const styleNote = (input.styleNote ?? "").trim().slice(0, 240);

  let loyaltyRewardApplied = 0;
  let loyaltyDiscountAmount = 0;
  let finalTotalPrice = totalPrice;
  const normalizedPhone = cleanPhone.replace(/[^0-9]/g, "");

  if (
    input.redeemLoyalty &&
    hasProFeatures(state.settings.plan, state.settings.trialEndsAt) &&
    state.settings.loyaltyEnabled &&
    normalizedPhone
  ) {
    const custCheck = await db.execute({
      sql: `SELECT id, loyalty_stamps
            FROM customers
            WHERE shop_id = ?
              AND REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?
            LIMIT 1`,
      args: [shopId, normalizedPhone],
    });
    const custRow = custCheck.rows[0];
    const currentStamps = Number(custRow?.loyalty_stamps ?? 0);
    if (custRow && currentStamps >= state.settings.loyaltyStampsRequired) {
      loyaltyDiscountAmount = Math.min(
        totalPrice,
        Math.max(0, state.settings.loyaltyDiscountAmount)
      );
      finalTotalPrice = Math.max(0, totalPrice - loyaltyDiscountAmount);
      loyaltyRewardApplied = 1;
      await db.execute({
        sql: `UPDATE customers
              SET loyalty_stamps = MAX(0, loyalty_stamps - ?),
                  loyalty_redeemed_count = loyalty_redeemed_count + 1
              WHERE id = ? AND shop_id = ?`,
        args: [
          state.settings.loyaltyStampsRequired,
          Number(custRow.id),
          shopId,
        ],
      });
    }
  }

  const result = await db.execute({
    sql: `INSERT INTO bookings (
      shop_id, ticket_code, customer_name, customer_phone, marketing_opt_in, barber_id,
      service_ids, service_names, total_duration_min, total_price,
      booking_type, scheduled_at, deposit_ref, style_note,
      loyalty_reward_applied, loyalty_discount_amount,
      status, payment_status, payment_method, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'waiting', 'unpaid', '', ?)`,
    args: [
      shopId,
      ticketCode,
      input.customerName.trim(),
      cleanPhone,
      optIn,
      assignedBarberId,
      JSON.stringify(selectedServices.map((s) => s.id)),
      serviceNames,
      totalDurationMin,
      finalTotalPrice,
      bookingType,
      scheduledAt,
      depositRef,
      styleNote,
      loyaltyRewardApplied,
      loyaltyDiscountAmount,
      now,
    ],
  });

  if (cleanPhone) {
    await db.execute({
      sql: `INSERT INTO customers (shop_id, name, phone, marketing_opt_in, visits_count, total_spent, last_visit_at)
            VALUES (?, ?, ?, ?, 0, 0, ?)
            ON CONFLICT(shop_id, phone) DO UPDATE SET
              name = excluded.name,
              marketing_opt_in = excluded.marketing_opt_in,
              last_visit_at = excluded.last_visit_at`,
      args: [shopId, input.customerName.trim(), cleanPhone, optIn, now],
    });
  }

  const insertedRes = await db.execute({
    sql: "SELECT * FROM bookings WHERE id = ?",
    args: [Number(result.lastInsertRowid)],
  });
  const barberMap = new Map(state.barbers.map((b) => [b.id, b.name]));
  return mapBooking(
    insertedRes.rows[0] as unknown as Record<string, unknown>,
    barberMap
  );
}

export async function updateBookingAction(
  slug: string,
  input: {
    bookingId: number;
    action: "start" | "complete" | "checkout" | "cancel" | "no_show" | "reassign";
    barberId?: number | null;
    paymentMethod?: "cash" | "duitnow_qr" | "card";
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const shopId = Number(shopRow.id);
  const now = Date.now();

  const bookingRes = await db.execute({
    sql: "SELECT * FROM bookings WHERE id = ? AND shop_id = ?",
    args: [input.bookingId, shopId],
  });
  const booking = bookingRes.rows[0] as unknown as
    | Record<string, unknown>
    | undefined;
  if (!booking) {
    throw new Error("Booking not found for this shop.");
  }

  if (input.action === "start") {
    let targetBarberId =
      input.barberId !== undefined
        ? input.barberId
        : booking.barber_id != null
          ? Number(booking.barber_id)
          : null;

    if (!targetBarberId) {
      const freeBarberRes = await db.execute({
        sql: `SELECT b.id
              FROM barbers b
              WHERE b.shop_id = ?
                AND b.is_on_duty = 1
                AND b.duty_status = 'available'
                AND NOT EXISTS (
                  SELECT 1 FROM bookings bk
                  WHERE bk.shop_id = b.shop_id
                    AND bk.barber_id = b.id
                    AND bk.status = 'in_progress'
                )
              ORDER BY
                CASE WHEN EXISTS (
                  SELECT 1 FROM bookings w
                  WHERE w.shop_id = b.shop_id
                    AND w.barber_id = b.id
                    AND w.booking_type = 'walk_in'
                    AND w.status = 'waiting'
                ) THEN 1 ELSE 0 END ASC,
                b.id ASC
              LIMIT 1`,
        args: [shopId],
      });
      if (freeBarberRes.rows[0]?.id != null) {
        targetBarberId = Number(freeBarberRes.rows[0].id);
      }
    }

    if (!targetBarberId) {
      throw new Error(
        "No free available barber right now. Finish an active cut or select a barber first."
      );
    }

    const busyRes = await db.execute({
      sql: "SELECT id FROM bookings WHERE shop_id = ? AND barber_id = ? AND status = 'in_progress' AND id != ?",
      args: [shopId, targetBarberId, input.bookingId],
    });
    if (busyRes.rows.length > 0) {
      throw new Error(
        "This barber is currently busy. Finish their current job first."
      );
    }

    const durationMin = Number(booking.total_duration_min || 30);
    const paceRes = await db.execute({
      sql: `SELECT barber_id, service_ids, total_duration_min, started_at, completed_at
            FROM bookings
            WHERE shop_id = ?
              AND status = 'completed'
              AND barber_id IS NOT NULL
              AND started_at IS NOT NULL
              AND completed_at IS NOT NULL
              AND completed_at > started_at
            ORDER BY completed_at DESC
            LIMIT 120`,
      args: [shopId],
    });
    const startPaceProfile = buildPaceProfile(
      paceRes.rows.map((r) => ({
        barberId: Number(r.barber_id),
        serviceIds: parseServiceIds(r.service_ids),
        plannedMin: Number(r.total_duration_min || 30),
        startedAt: Number(r.started_at),
        completedAt: Number(r.completed_at),
      })),
      now
    );
    const learnedDurationMin = predictBookingDurationMin(
      durationMin,
      targetBarberId,
      parseServiceIds(booking.service_ids),
      startPaceProfile
    );
    const estimatedEndAt = now + learnedDurationMin * 60_000;

    await db.execute({
      sql: `UPDATE bookings
            SET status = 'in_progress', barber_id = ?, started_at = ?, estimated_end_at = ?
            WHERE id = ? AND shop_id = ?`,
      args: [targetBarberId, now, estimatedEndAt, input.bookingId, shopId],
    });
    await db.execute({
      sql: `UPDATE barbers
            SET duty_status = 'available', is_on_duty = 1
            WHERE id = ? AND shop_id = ?`,
      args: [targetBarberId, shopId],
    });
    await recordBarberStatusChange(db, shopId, targetBarberId, "available", now);
  } else if (input.action === "complete" || input.action === "checkout") {
    const method = input.paymentMethod ?? "cash";
    await db.execute({
      sql: `UPDATE bookings
            SET status = 'completed', payment_status = 'paid', payment_method = ?, completed_at = ?
            WHERE id = ? AND shop_id = ?`,
      args: [method, now, input.bookingId, shopId],
    });

    const phone = String(booking.customer_phone ?? "").trim();
    if (phone) {
      const awardStamp =
        Boolean(shopRow.loyalty_enabled) &&
        hasProFeatures(
          String(shopRow.plan ?? "starter"),
          shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null
        ) &&
        Number(booking.loyalty_reward_applied ?? 0) === 0
          ? 1
          : 0;
      const phoneDigits = normalizePhoneDigits(phone);
      await db.execute({
        sql: `UPDATE customers
              SET visits_count = visits_count + 1,
                  total_spent = total_spent + ?,
                  last_visit_at = ?,
                  loyalty_stamps = loyalty_stamps + ?
              WHERE shop_id = ?
                AND (phone = ? OR REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?)`,
        args: [
          Number(booking.total_price ?? 0),
          now,
          awardStamp,
          shopId,
          phone,
          phoneDigits,
        ],
      });
    }
  } else if (input.action === "cancel") {
    await db.execute({
      sql: "UPDATE bookings SET status = 'cancelled', completed_at = ? WHERE id = ? AND shop_id = ?",
      args: [now, input.bookingId, shopId],
    });
    const phone = String(booking.customer_phone ?? "").trim();
    if (phone && Number(booking.loyalty_reward_applied ?? 0) === 1) {
      const stampsRequired = Math.max(
        2,
        Number(shopRow.loyalty_stamps_required ?? 5)
      );
      const phoneDigits = normalizePhoneDigits(phone);
      await db.execute({
        sql: `UPDATE customers
              SET loyalty_stamps = loyalty_stamps + ?,
                  loyalty_redeemed_count = MAX(0, loyalty_redeemed_count - 1)
              WHERE shop_id = ?
                AND (phone = ? OR REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?)`,
        args: [stampsRequired, shopId, phone, phoneDigits],
      });
    }
  } else if (input.action === "no_show") {
    await db.execute({
      sql: "UPDATE bookings SET status = 'no_show', completed_at = ? WHERE id = ? AND shop_id = ?",
      args: [now, input.bookingId, shopId],
    });
    const phone = String(booking.customer_phone ?? "").trim();
    if (phone) {
      await db.execute({
        sql: "UPDATE customers SET no_show_count = no_show_count + 1 WHERE shop_id = ? AND phone = ?",
        args: [shopId, phone],
      });
    }
  } else if (input.action === "reassign") {
    await db.execute({
      sql: "UPDATE bookings SET barber_id = ? WHERE id = ? AND shop_id = ?",
      args: [input.barberId ?? null, input.bookingId, shopId],
    });
  }
}

export async function upsertService(
  slug: string,
  input: {
    id?: number;
    name: string;
    description?: string;
    price: number;
    durationMin: number;
    category?: string;
    isActive?: boolean;
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const shopId = Number(shopRow.id);

  if (input.id) {
    await db.execute({
      sql: `UPDATE services
            SET name = ?, description = ?, price = ?, duration_min = ?, category = ?, is_active = ?
            WHERE id = ? AND shop_id = ?`,
      args: [
        input.name.trim(),
        (input.description ?? "").trim(),
        Number(input.price),
        Math.max(5, Math.round(Number(input.durationMin))),
        (input.category ?? "Haircut").trim(),
        input.isActive === false ? 0 : 1,
        input.id,
        shopId,
      ],
    });
  } else {
    const maxRes = await db.execute({
      sql: "SELECT COALESCE(MAX(sort_order), 0) as m FROM services WHERE shop_id = ?",
      args: [shopId],
    });
    const nextOrder = Number(maxRes.rows[0]?.m ?? 0) + 1;
    await db.execute({
      sql: `INSERT INTO services (shop_id, name, description, price, duration_min, category, is_active, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        shopId,
        input.name.trim(),
        (input.description ?? "").trim(),
        Number(input.price),
        Math.max(5, Math.round(Number(input.durationMin))),
        (input.category ?? "Haircut").trim(),
        input.isActive === false ? 0 : 1,
        nextOrder,
      ],
    });
  }
}

export async function deleteService(slug: string, id: number): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  await db.execute({
    sql: "DELETE FROM services WHERE id = ? AND shop_id = ?",
    args: [id, Number(shopRow.id)],
  });
}

export async function upsertServiceUpsell(
  slug: string,
  input: {
    id?: number;
    name: string;
    pitch?: string;
    price: number;
    durationMin?: number;
    triggerCategory?: string;
    isActive?: boolean;
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const isPro = hasProFeatures(
    String(shopRow.plan ?? "starter"),
    shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null
  );
  if (!isPro) {
    throw new Error("Smart Service Upsell requires Pro plan.");
  }
  const shopId = Number(shopRow.id);
  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error("Add-on name is required.");
  }
  const price = Math.max(0, Number(input.price || 0));
  const durationMin = Math.max(0, Math.round(Number(input.durationMin ?? 10)));
  const triggerCategory = (input.triggerCategory ?? "All").trim() || "All";
  const pitch = (input.pitch ?? "").trim();

  if (input.id) {
    await db.execute({
      sql: `UPDATE service_upsells
            SET name = ?, pitch = ?, price = ?, duration_min = ?, trigger_category = ?, is_active = ?
            WHERE id = ? AND shop_id = ?`,
      args: [
        cleanName,
        pitch,
        price,
        durationMin,
        triggerCategory,
        input.isActive === false ? 0 : 1,
        input.id,
        shopId,
      ],
    });
  } else {
    const maxRes = await db.execute({
      sql: "SELECT COALESCE(MAX(sort_order), 0) as m FROM service_upsells WHERE shop_id = ?",
      args: [shopId],
    });
    const nextOrder = Number(maxRes.rows[0]?.m ?? 0) + 1;
    await db.execute({
      sql: `INSERT INTO service_upsells (shop_id, name, pitch, price, duration_min, trigger_category, is_active, sort_order)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        shopId,
        cleanName,
        pitch,
        price,
        durationMin,
        triggerCategory,
        input.isActive === false ? 0 : 1,
        nextOrder,
      ],
    });
  }
}

export async function deleteServiceUpsell(
  slug: string,
  id: number
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const isPro = hasProFeatures(
    String(shopRow.plan ?? "starter"),
    shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null
  );
  if (!isPro) {
    throw new Error("Smart Service Upsell requires Pro plan.");
  }
  await db.execute({
    sql: "DELETE FROM service_upsells WHERE id = ? AND shop_id = ?",
    args: [id, Number(shopRow.id)],
  });
}

export async function getDailySummaryMetrics(
  slug: string
): Promise<DailySummaryMetrics> {
  const db = await getDb();
  const shopRow = await getShopRowMetaBySlug(slug);
  const shopId = Number(shopRow.id);
  const now = Date.now();
  const mytOffsetMs = 8 * 60 * 60 * 1000;
  const mytNow = new Date(now + mytOffsetMs);
  const startOfDayMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), mytNow.getUTCDate()) -
    mytOffsetMs;
  const dateIso = getMalaysiaDateKey(now);
  const dateLabel = new Date(now).toLocaleDateString("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const [revRes, topRes, statusRes, custRes] = await Promise.all([
    db.execute({
      sql: `SELECT
              COALESCE(SUM(total_price), 0) as total_rev,
              COALESCE(SUM(CASE WHEN payment_method = 'cash' THEN total_price ELSE 0 END), 0) as cash_rev,
              COALESCE(SUM(CASE WHEN payment_method = 'duitnow_qr' THEN total_price ELSE 0 END), 0) as qr_rev,
              COUNT(*) as paid_cuts
            FROM bookings
            WHERE shop_id = ? AND payment_status = 'paid' AND completed_at >= ?`,
      args: [shopId, startOfDayMs],
    }),
    db.execute({
      sql: `SELECT b.barber_id, br.name as barber_name,
                   COALESCE(SUM(b.total_price), 0) as rev,
                   COUNT(*) as cuts
            FROM bookings b
            LEFT JOIN barbers br ON br.id = b.barber_id
            WHERE b.shop_id = ? AND b.payment_status = 'paid' AND b.completed_at >= ?
              AND b.barber_id IS NOT NULL
            GROUP BY b.barber_id
            ORDER BY rev DESC, cuts DESC
            LIMIT 1`,
      args: [shopId, startOfDayMs],
    }),
    db.execute({
      sql: `SELECT
              COALESCE(SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END), 0) as no_shows,
              COALESCE(SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelled
            FROM bookings
            WHERE shop_id = ? AND (completed_at >= ? OR created_at >= ?)`,
      args: [shopId, startOfDayMs, startOfDayMs],
    }),
    db.execute({
      sql: `SELECT DISTINCT b.customer_phone,
                   COALESCE(c.visits_count, 1) as visits_count,
                   (SELECT COUNT(*) FROM bookings prev
                    WHERE prev.shop_id = b.shop_id
                      AND prev.customer_phone = b.customer_phone
                      AND prev.created_at < ?) as prior_bookings
            FROM bookings b
            LEFT JOIN customers c ON c.shop_id = b.shop_id AND c.phone = b.customer_phone
            WHERE b.shop_id = ? AND b.created_at >= ? AND b.customer_phone != ''`,
      args: [startOfDayMs, shopId, startOfDayMs],
    }),
  ]);

  let repeatCustomers = 0;
  let newCustomers = 0;
  for (const row of custRes.rows) {
    const visits = Number(row.visits_count ?? 1);
    const prior = Number(row.prior_bookings ?? 0);
    if (prior > 0 || visits > 1) {
      repeatCustomers++;
    } else {
      newCustomers++;
    }
  }

  const rev = revRes.rows[0];
  const top = topRes.rows[0];
  const status = statusRes.rows[0];

  return {
    dateLabel,
    dateIso,
    currency: String(shopRow.currency ?? "RM"),
    shopName: String(shopRow.name ?? slug),
    totalRevenue: Number(rev?.total_rev ?? 0),
    cashRevenue: Number(rev?.cash_rev ?? 0),
    qrRevenue: Number(rev?.qr_rev ?? 0),
    paidCuts: Number(rev?.paid_cuts ?? 0),
    topBarberName: top?.barber_name ? String(top.barber_name) : null,
    topBarberRevenue: Number(top?.rev ?? 0),
    topBarberCuts: Number(top?.cuts ?? 0),
    repeatCustomers,
    newCustomers,
    noShows: Number(status?.no_shows ?? 0),
    cancelled: Number(status?.cancelled ?? 0),
  };
}

function normalizePhoneDigits(raw: string): string {
  return raw.replace(/[^0-9]/g, "");
}

export async function getCustomerLoyaltyStatus(
  slug: string,
  rawPhone: string
): Promise<LoyaltyStatus> {
  const shopRow = await getShopRowMetaBySlug(slug);
  const isPro = hasProFeatures(
    String(shopRow.plan ?? "starter"),
    shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null
  );
  const enabled = isPro && Boolean(shopRow.loyalty_enabled ?? 0);
  const stampsRequired = Math.max(
    2,
    Number(shopRow.loyalty_stamps_required ?? 5)
  );
  const rewardLabel = String(
    shopRow.loyalty_reward_label || "RM 10 Off Your Next Cut"
  );
  const discountAmount = Math.max(
    0,
    Number(shopRow.loyalty_discount_amount ?? 10)
  );

  if (!enabled) {
    return {
      enabled: false,
      found: false,
      stamps: 0,
      stampsRequired,
      redeemedCount: 0,
      rewardReady: false,
      rewardLabel: "",
      discountAmount: 0,
    };
  }

  const digits = normalizePhoneDigits(rawPhone);
  if (!digits || digits.length < 7) {
    return {
      enabled: true,
      found: false,
      stamps: 0,
      stampsRequired,
      redeemedCount: 0,
      rewardReady: false,
      rewardLabel,
      discountAmount,
    };
  }

  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT name, loyalty_stamps, loyalty_redeemed_count
          FROM customers
          WHERE shop_id = ?
            AND REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?
          LIMIT 1`,
    args: [Number(shopRow.id), digits],
  });
  const row = res.rows[0];
  if (!row) {
    return {
      enabled: true,
      found: false,
      stamps: 0,
      stampsRequired,
      redeemedCount: 0,
      rewardReady: false,
      rewardLabel,
      discountAmount,
    };
  }
  const stamps = Number(row.loyalty_stamps ?? 0);
  return {
    enabled: true,
    found: true,
    customerName: String(row.name ?? ""),
    stamps,
    stampsRequired,
    redeemedCount: Number(row.loyalty_redeemed_count ?? 0),
    rewardReady: stamps >= stampsRequired,
    rewardLabel,
    discountAmount,
  };
}

export interface CustomerReturningProfile {
  found: boolean;
  customerName: string;
  visitsCount: number;
  lastServiceIds: number[];
  lastServiceNames: string;
  lastBarberId: number | null;
  lastBarberName: string;
}

export async function getCustomerReturningProfile(
  slug: string,
  rawPhone: string
): Promise<CustomerReturningProfile> {
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits || digits.length < 7) {
    return {
      found: false,
      customerName: "",
      visitsCount: 0,
      lastServiceIds: [],
      lastServiceNames: "",
      lastBarberId: null,
      lastBarberName: "",
    };
  }
  const shopRow = await getShopRowMetaBySlug(slug);
  const shopId = Number(shopRow.id);
  const db = await getDb();

  const [custRes, lastBookingRes] = await Promise.all([
    db.execute({
      sql: `SELECT name, visits_count
            FROM customers
            WHERE shop_id = ?
              AND REPLACE(REPLACE(REPLACE(phone, '-', ''), ' ', ''), '+', '') = ?
            LIMIT 1`,
      args: [shopId, digits],
    }),
    db.execute({
      sql: `SELECT b.customer_name, b.service_ids, b.service_names, b.barber_id,
                   COALESCE(br.name, '') as barber_name
            FROM bookings b
            LEFT JOIN barbers br ON br.id = b.barber_id AND br.shop_id = b.shop_id
            WHERE b.shop_id = ?
              AND REPLACE(REPLACE(REPLACE(b.customer_phone, '-', ''), ' ', ''), '+', '') = ?
              AND b.status IN ('completed', 'in_progress', 'waiting')
            ORDER BY b.created_at DESC
            LIMIT 1`,
      args: [shopId, digits],
    }),
  ]);

  const custRow = custRes.rows[0];
  const bookRow = lastBookingRes.rows[0];
  if (!custRow && !bookRow) {
    return {
      found: false,
      customerName: "",
      visitsCount: 0,
      lastServiceIds: [],
      lastServiceNames: "",
      lastBarberId: null,
      lastBarberName: "",
    };
  }

  let parsedServiceIds: number[] = [];
  if (bookRow?.service_ids) {
    try {
      const rawIds = JSON.parse(String(bookRow.service_ids));
      if (Array.isArray(rawIds)) {
        parsedServiceIds = rawIds
          .map((n) => Number(n))
          .filter((n) => Number.isFinite(n) && n > 0);
      }
    } catch {
      parsedServiceIds = [];
    }
  }

  return {
    found: true,
    customerName: String(custRow?.name ?? bookRow?.customer_name ?? ""),
    visitsCount: Number(custRow?.visits_count ?? 1),
    lastServiceIds: parsedServiceIds,
    lastServiceNames: String(bookRow?.service_names ?? ""),
    lastBarberId: bookRow?.barber_id != null ? Number(bookRow.barber_id) : null,
    lastBarberName: String(bookRow?.barber_name ?? ""),
  };
}

export async function markDailySummarySent(
  slug: string,
  dateIso: string
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "UPDATE shops SET daily_summary_sent_date = ? WHERE slug = ?",
    args: [dateIso, slug],
  });
}

async function recordBarberStatusChange(
  db: Client,
  shopId: number,
  barberId: number,
  status: BarberDutyStatus,
  now: number
): Promise<void> {
  const openRes = await db.execute({
    sql: `SELECT id, status FROM barber_status_logs
          WHERE shop_id = ? AND barber_id = ? AND ended_at IS NULL
          ORDER BY id DESC
          LIMIT 1`,
    args: [shopId, barberId],
  });
  const openRow = openRes.rows[0];
  if (openRow && String(openRow.status) === status) {
    return;
  }
  await db.execute({
    sql: `UPDATE barber_status_logs
          SET ended_at = ?
          WHERE shop_id = ? AND barber_id = ? AND ended_at IS NULL`,
    args: [now, shopId, barberId],
  });
  await db.execute({
    sql: `INSERT INTO barber_status_logs (shop_id, barber_id, status, started_at, ended_at)
          VALUES (?, ?, ?, ?, NULL)`,
    args: [shopId, barberId, status, now],
  });
}

export async function upsertBarber(
  slug: string,
  input: {
    id?: number;
    name: string;
    specialty?: string;
    avatarColor?: string;
    avatarUrl?: string;
    isOnDuty?: boolean;
    dutyStatus?: BarberDutyStatus;
    commissionPct?: number;
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const shopId = Number(shopRow.id);

  const resolvedStatus: BarberDutyStatus = input.dutyStatus
    ? normalizeBarberDutyStatus(input.dutyStatus)
    : input.isOnDuty === false
      ? "on_leave"
      : "available";
  const resolvedOnDuty = resolvedStatus === "on_leave" ? 0 : 1;
  const resolvedCommissionPct =
    input.commissionPct !== undefined && Number.isFinite(Number(input.commissionPct))
      ? Math.min(100, Math.max(0, Number(input.commissionPct)))
      : 50;

  if (input.id) {
    if (
      input.avatarUrl !== undefined &&
      !input.avatarUrl.startsWith("/api/s/")
    ) {
      await db.execute({
        sql: `UPDATE barbers
              SET name = ?, specialty = ?, avatar_color = ?, avatar_url = ?, is_on_duty = ?, duty_status = ?, commission_pct = ?
              WHERE id = ? AND shop_id = ?`,
        args: [
          input.name.trim(),
          (input.specialty ?? "Master Barber").trim(),
          input.avatarColor ?? "#D4A853",
          input.avatarUrl,
          resolvedOnDuty,
          resolvedStatus,
          resolvedCommissionPct,
          input.id,
          shopId,
        ],
      });
    } else {
      await db.execute({
        sql: `UPDATE barbers
              SET name = ?, specialty = ?, avatar_color = ?, is_on_duty = ?, duty_status = ?, commission_pct = ?
              WHERE id = ? AND shop_id = ?`,
        args: [
          input.name.trim(),
          (input.specialty ?? "Master Barber").trim(),
          input.avatarColor ?? "#D4A853",
          resolvedOnDuty,
          resolvedStatus,
          resolvedCommissionPct,
          input.id,
          shopId,
        ],
      });
    }
    await recordBarberStatusChange(
      db,
      shopId,
      input.id,
      resolvedStatus,
      Date.now()
    );
  } else {
    const isStarterPlan = String(shopRow.plan) === "starter";
  if (isStarterPlan) {
      const cntRes = await db.execute({
        sql: "SELECT COUNT(*) as cnt FROM barbers WHERE shop_id = ?",
        args: [shopId],
      });
      if (Number(cntRes.rows[0]?.cnt ?? 0) >= 3) {
        throw new Error(
          "Starter plan supports up to 3 barbers. Upgrade to Pro for unlimited barbers."
        );
      }
    }
    const insertRes = await db.execute({
      sql: `INSERT INTO barbers (shop_id, name, specialty, avatar_color, avatar_url, is_on_duty, duty_status, commission_pct)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        shopId,
        input.name.trim(),
        (input.specialty ?? "Master Barber").trim(),
        input.avatarColor ?? "#D4A853",
        input.avatarUrl ?? "",
        resolvedOnDuty,
        resolvedStatus,
        resolvedCommissionPct,
      ],
    });
    const newBarberId = Number(insertRes.lastInsertRowid ?? 0);
    if (newBarberId > 0) {
      await recordBarberStatusChange(
        db,
        shopId,
        newBarberId,
        resolvedStatus,
        Date.now()
      );
    }
  }
}

export async function updateBarberDutyStatus(
  slug: string,
  id: number,
  dutyStatus: BarberDutyStatus
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const shopId = Number(shopRow.id);
  const status = normalizeBarberDutyStatus(dutyStatus);
  await db.execute({
    sql: `UPDATE barbers
          SET duty_status = ?, is_on_duty = ?
          WHERE id = ? AND shop_id = ?`,
    args: [status, status === "on_leave" ? 0 : 1, id, shopId],
  });
  await recordBarberStatusChange(db, shopId, id, status, Date.now());
}

export async function deleteBarber(slug: string, id: number): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  await db.execute({
    sql: "DELETE FROM barbers WHERE id = ? AND shop_id = ?",
    args: [id, Number(shopRow.id)],
  });
}

export async function updateShopSettings(
  slug: string,
  input: Partial<ShopSettings>
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  assertShopActiveRow(slug, shopRow as unknown as Record<string, unknown>);
  const shopId = Number(shopRow.id);
  const isPro = hasProFeatures(
    String(shopRow.plan ?? "starter"),
    shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : null
  );

  const updates: [string, InValue][] = [];
  if (input.shopName !== undefined) updates.push(["name", input.shopName.trim()]);
  if (input.tagline !== undefined) updates.push(["tagline", input.tagline.trim()]);
  if (input.currency !== undefined) updates.push(["currency", input.currency.trim()]);
  if (input.defaultDurationMin !== undefined) {
    updates.push([
      "default_duration_min",
      Math.max(5, Math.round(Number(input.defaultDurationMin))),
    ]);
  }
  if (input.openHours !== undefined) updates.push(["open_hours", input.openHours.trim()]);
  if (input.openTime !== undefined) updates.push(["open_time", input.openTime.trim()]);
  if (input.closeTime !== undefined) updates.push(["close_time", input.closeTime.trim()]);
  if (input.openTime !== undefined || input.closeTime !== undefined) {
    const nextOpen = input.openTime?.trim() ?? String(shopRow.open_time ?? "10:00");
    const nextClose = input.closeTime?.trim() ?? String(shopRow.close_time ?? "22:00");
    updates.push(["open_hours", formatOpenHoursRange(nextOpen, nextClose)]);
  }
  if (input.logoUrl !== undefined && !input.logoUrl.startsWith("/api/s/")) {
    updates.push(["logo_url", input.logoUrl.trim()]);
  }
  if (
    input.duitnowQrUrl !== undefined &&
    !input.duitnowQrUrl.startsWith("/api/s/")
  ) {
    updates.push(["duitnow_qr_url", input.duitnowQrUrl.trim()]);
  }
  if (isPro && input.youtubeUrl !== undefined) {
    updates.push(["youtube_url", input.youtubeUrl.trim()]);
  }
  if (input.ownerName !== undefined) updates.push(["owner_name", input.ownerName.trim()]);
  if (input.phone !== undefined) updates.push(["phone", input.phone.trim()]);
  if (input.ssmName !== undefined) updates.push(["ssm_name", input.ssmName.trim()]);
  if (input.ssmNumber !== undefined) updates.push(["ssm_number", input.ssmNumber.trim()]);
  if (input.address !== undefined) updates.push(["address", input.address.trim()]);
  if (input.gracePeriodMin !== undefined) {
    updates.push([
      "grace_period_min",
      Math.max(5, Math.round(Number(input.gracePeriodMin))),
    ]);
  }
  if (input.depositAmount !== undefined) {
    updates.push(["deposit_amount", Math.max(0, Number(input.depositAmount))]);
  }
  if (isPro && input.voiceCalloutEnabled !== undefined) {
    updates.push(["voice_callout_enabled", input.voiceCalloutEnabled ? 1 : 0]);
  }
  if (isPro && input.voiceCalloutVoice !== undefined) {
    updates.push([
      "voice_callout_voice",
      String(input.voiceCalloutVoice).trim().slice(0, 160),
    ]);
  }
  if (isPro && input.upsellEnabled !== undefined) {
    updates.push(["upsell_enabled", input.upsellEnabled ? 1 : 0]);
  }
  if (isPro && input.dailySummaryEnabled !== undefined) {
    updates.push(["daily_summary_enabled", input.dailySummaryEnabled ? 1 : 0]);
  }
  if (isPro && input.loyaltyEnabled !== undefined) {
    updates.push(["loyalty_enabled", input.loyaltyEnabled ? 1 : 0]);
  }
  if (isPro && input.loyaltyStampsRequired !== undefined) {
    updates.push([
      "loyalty_stamps_required",
      Math.min(20, Math.max(2, Math.round(Number(input.loyaltyStampsRequired)))),
    ]);
  }
  if (isPro && input.loyaltyRewardLabel !== undefined) {
    updates.push([
      "loyalty_reward_label",
      String(input.loyaltyRewardLabel).trim().slice(0, 80) ||
        "RM 10 Off Your Next Cut",
    ]);
  }
  if (isPro && input.loyaltyDiscountAmount !== undefined) {
    updates.push([
      "loyalty_discount_amount",
      Math.max(0, Number(input.loyaltyDiscountAmount)),
    ]);
  }
  if (input.adminPin !== undefined && input.adminPin.trim()) {
    updates.push(["admin_pin", input.adminPin.trim()]);
  }
  if (input.ownerPin !== undefined && input.ownerPin.trim()) {
    updates.push(["owner_pin", input.ownerPin.trim()]);
  }

  if (updates.length > 0) {
    const setSql = updates.map(([col]) => `${col} = ?`).join(", ");
    await db.execute({
      sql: `UPDATE shops SET ${setSql} WHERE id = ?`,
      args: [...updates.map(([, val]) => val), shopId],
    });
  }
}

export async function verifyShopPin(
  slug: string,
  pin: string,
  role: "staff" | "owner" = "staff"
): Promise<boolean> {
  const shopRow = await getShopRowBySlug(slug);
  const cleanPin = pin.trim();
  const ownerPin = String(shopRow.owner_pin ?? "0000");
  const staffPin = String(shopRow.admin_pin ?? "1234");
  if (role === "owner") {
    return cleanPin === ownerPin;
  }
  return cleanPin === staffPin || cleanPin === ownerPin;
}

export async function activateShopSubscription(
  slug: string,
  newPlan?: "starter" | "pro" | "enterprise",
  billingCycle: "monthly" | "yearly" = "monthly"
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  const currentNext =
    shopRow.next_billing_at != null ? Number(shopRow.next_billing_at) : 0;
  const baseTime = Math.max(Date.now(), currentNext);
  const durationDays = billingCycle === "yearly" ? 365 : 30;
  const nextBillingAt = baseTime + durationDays * 86_400_000;

  const effectivePlan =
    newPlan && ["starter", "pro", "enterprise"].includes(newPlan)
      ? newPlan
      : String(shopRow.plan);

  if (newPlan && ["starter", "pro", "enterprise"].includes(newPlan)) {
    await db.execute({
      sql: "UPDATE shops SET subscription_status = 'active', plan = ?, trial_ends_at = NULL, next_billing_at = ?, renewal_reminded_at = NULL WHERE id = ?",
      args: [newPlan, nextBillingAt, Number(shopRow.id)],
    });
  } else {
    await db.execute({
      sql: "UPDATE shops SET subscription_status = 'active', next_billing_at = ?, renewal_reminded_at = NULL WHERE id = ?",
      args: [nextBillingAt, Number(shopRow.id)],
    });
  }

  const normalizedSsm = normalizeSsmNumber(String(shopRow.ssm_number ?? ""));
  if (effectivePlan === "enterprise" && normalizedSsm) {
    await db.execute({
      sql: `UPDATE shops
            SET subscription_status = 'active', plan = 'enterprise', trial_ends_at = NULL,
                next_billing_at = ?, renewal_reminded_at = NULL
            WHERE ssm_number != ''
              AND REPLACE(REPLACE(UPPER(TRIM(ssm_number)), '-', ''), ' ', '') = ?`,
      args: [nextBillingAt, normalizedSsm],
    });
  }
}

export async function recordNotificationLog(
  slug: string,
  entry: {
    customerName: string;
    customerPhone: string;
    channel: "whatsapp_cloud" | "twilio_sms" | "simulated";
    eventType: NotificationLog["eventType"];
    message: string;
    status: "sent" | "logged";
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  await db.execute({
    sql: `INSERT INTO notifications_log (shop_id, customer_name, customer_phone, channel, event_type, message, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      Number(shopRow.id),
      entry.customerName,
      entry.customerPhone,
      entry.channel,
      entry.eventType,
      entry.message,
      entry.status,
      Date.now(),
    ],
  });
}

export async function getNextWaitingWithShopName(slug: string): Promise<{
  customerName: string;
  customerPhone: string;
  ticketCode: string;
  shopName: string;
} | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT b.ticket_code, b.customer_name, b.customer_phone, s.name as shop_name
          FROM bookings b
          JOIN shops s ON s.id = b.shop_id
          WHERE s.slug = ? AND b.status = 'waiting' AND b.booking_type = 'walk_in'
          ORDER BY b.created_at ASC
          LIMIT 1`,
    args: [slug],
  });
  const row = res.rows[0];
  if (!row || !String(row.customer_phone ?? "").trim()) return null;
  return {
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    ticketCode: String(row.ticket_code),
    shopName: String(row.shop_name),
  };
}

export async function getNextWaitingForShop(slug: string): Promise<{
  customerName: string;
  customerPhone: string;
  ticketCode: string;
} | null> {
  const state = await getShopState(slug);
  const next = state.queue[0];
  if (!next || !next.customerPhone) return null;
  return {
    customerName: next.customerName,
    customerPhone: next.customerPhone,
    ticketCode: next.ticketCode,
  };
}

export async function getMonthlyInactiveCustomers(
  slug: string,
  includeAllForDemo = false
): Promise<{ name: string; phone: string }[]> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  const shopId = Number(shopRow.id);
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  const res = includeAllForDemo
    ? await db.execute({
        sql: "SELECT name, phone FROM customers WHERE shop_id = ? AND marketing_opt_in = 1",
        args: [shopId],
      })
    : await db.execute({
        sql: "SELECT name, phone FROM customers WHERE shop_id = ? AND marketing_opt_in = 1 AND last_visit_at <= ?",
        args: [shopId, thirtyDaysAgo],
      });

  return res.rows.map((r) => ({
    name: String(r.name),
    phone: String(r.phone),
  }));
}

export async function getAllShopSlugs(): Promise<string[]> {
  const db = await getDb();
  const res = await db.execute("SELECT slug FROM shops");
  return res.rows.map((r) => String(r.slug));
}

export interface DuePreBookReminder {
  bookingId: number;
  ticketCode: string;
  customerName: string;
  customerPhone: string;
  scheduledAt: number;
  tier: "3h" | "1h" | "30m";
}

export async function getDuePreBookingReminders(
  slug: string
): Promise<DuePreBookReminder[]> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  const shopId = Number(shopRow.id);
  const now = Date.now();

  const res = await db.execute({
    sql: `SELECT id, ticket_code, customer_name, customer_phone, scheduled_at,
                 reminded_3h, reminded_1h, reminded_30m
          FROM bookings
          WHERE shop_id = ?
            AND status = 'waiting'
            AND booking_type = 'pre_book'
            AND scheduled_at IS NOT NULL
            AND scheduled_at > ?`,
    args: [shopId, now],
  });

  const due: DuePreBookReminder[] = [];
  for (const r of res.rows) {
    const scheduledAt = Number(r.scheduled_at);
    const diffMs = scheduledAt - now;
    if (diffMs <= 30 * 60_000 && !Number(r.reminded_30m)) {
      due.push({
        bookingId: Number(r.id),
        ticketCode: String(r.ticket_code),
        customerName: String(r.customer_name),
        customerPhone: String(r.customer_phone),
        scheduledAt,
        tier: "30m",
      });
    } else if (
      diffMs <= 60 * 60_000 &&
      diffMs > 30 * 60_000 &&
      !Number(r.reminded_1h)
    ) {
      due.push({
        bookingId: Number(r.id),
        ticketCode: String(r.ticket_code),
        customerName: String(r.customer_name),
        customerPhone: String(r.customer_phone),
        scheduledAt,
        tier: "1h",
      });
    } else if (
      diffMs <= 3 * 60 * 60_000 &&
      diffMs > 60 * 60_000 &&
      !Number(r.reminded_3h)
    ) {
      due.push({
        bookingId: Number(r.id),
        ticketCode: String(r.ticket_code),
        customerName: String(r.customer_name),
        customerPhone: String(r.customer_phone),
        scheduledAt,
        tier: "3h",
      });
    }
  }
  return due;
}

export async function markPreBookingReminded(
  bookingId: number,
  tier: "3h" | "1h" | "30m"
): Promise<void> {
  const db = await getDb();
  const col =
    tier === "30m"
      ? "reminded_30m"
      : tier === "1h"
        ? "reminded_1h"
        : "reminded_3h";
  await db.execute({
    sql: `UPDATE bookings SET ${col} = 1 WHERE id = ?`,
    args: [bookingId],
  });
}

export const DEFAULT_SAAS_PLANS: SaasPlanConfig[] = [
  {
    id: "trial",
    name: "7-Day Free Trial",
    priceMyr: 0,
    yearlyPriceMyr: 0,
    description:
      "Try all Pro features free for 7 days — no payment required upfront.",
    features: [
      "All Pro features free for 7 days",
      "Unlimited barbers & services",
      "TV Queue Board, Pre-Booking, Loyalty & AI tools",
      "1 free trial per SSM registration",
    ],
    highlight: false,
  },
  {
    id: "starter",
    name: "Starter",
    priceMyr: 49,
    yearlyPriceMyr: 490,
    description: "Essential walk-in queue for independent 1–3 chair shops.",
    features: [
      "Dedicated QR walk-in check-in page",
      "Up to 3 active barbers",
      "Phone Auto-Fill, Turn Chime & No-Show Flag",
      "Cash & DuitNow QR checkout",
    ],
    highlight: false,
  },
  {
    id: "pro",
    name: "Pro",
    priceMyr: 99,
    yearlyPriceMyr: 990,
    description:
      "Full barbershop suite for busy shops — run on your own devices.",
    features: [
      "Unlimited barbers & services",
      "Advance Pre-Booking & auto-reminders",
      "Lobby TV Queue Board, Voice & Music",
      "AI Zero-Wait, Peak-Hour, Style & Commission Payouts",
    ],
    highlight: true,
  },
  {
    id: "enterprise",
    name: "Enterprise",
    priceMyr: 199,
    yearlyPriceMyr: 1990,
    description: "Multi-branch management for growing barbershop groups.",
    features: [
      "Everything included in Pro",
      "Up to 5 shop branches under 1 SSM",
      "Brand logo & DuitNow QR per branch",
      "Priority onboarding & WhatsApp support",
    ],
    highlight: false,
  },
];

export async function getSaasPlans(): Promise<SaasPlanConfig[]> {
  const db = await getDb();
  const res = await db.execute(
    "SELECT * FROM saas_plans ORDER BY sort_order ASC"
  );
  // Clean up legacy wording in existing DB rows if still present
  for (const r of res.rows) {
    const id = String(r.id);
    const fj = String(r.features_json ?? "");
    const shouldRefresh =
      (id === "trial" &&
        (fj.includes("ToyyibPay") || fj.includes("Upgrade anytime"))) ||
      (id === "starter" && fj.includes("Configurable service durations")) ||
      (id === "pro" && fj.includes("Web Operations Console")) ||
      (id === "enterprise" &&
        (fj.includes("Custom domain") ||
          fj.includes("workspaces") ||
          fj.includes("Centralized floor oversight")));
    if (shouldRefresh) {
      const defPlan = DEFAULT_SAAS_PLANS.find((p) => p.id === id);
      if (defPlan) {
        await db.execute({
          sql: "UPDATE saas_plans SET description = ?, features_json = ? WHERE id = ?",
          args: [defPlan.description, JSON.stringify(defPlan.features), id],
        });
      }
    }
  }
  const existingIds = new Set(res.rows.map((r) => String(r.id)));
  if (res.rows.length === 0 || !existingIds.has("trial")) {
    for (let i = 0; i < DEFAULT_SAAS_PLANS.length; i++) {
      const p = DEFAULT_SAAS_PLANS[i];
      if (!existingIds.has(p.id)) {
        await db.execute({
          sql: `INSERT OR IGNORE INTO saas_plans (id, name, price_myr, yearly_price_myr, description, features_json, highlight, sort_order)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            p.id,
            p.name,
            p.priceMyr,
            p.yearlyPriceMyr,
            p.description,
            JSON.stringify(p.features),
            p.highlight ? 1 : 0,
            i,
          ],
        });
      }
    }
    const refreshed = await db.execute(
      "SELECT * FROM saas_plans ORDER BY sort_order ASC"
    );
    return refreshed.rows.map((r) => {
      let features: string[] = [];
      try {
        features = JSON.parse(String(r.features_json || "[]"));
      } catch {
        features = [];
      }
      return {
        id: String(r.id) as SaasPlanConfig["id"],
        name: String(r.name),
        priceMyr: Number(r.price_myr),
        yearlyPriceMyr: Number(r.yearly_price_myr ?? 0),
        description: String(r.description ?? ""),
        features,
        highlight: Boolean(r.highlight),
      };
    });
  }

  return res.rows.map((r) => {
    let features: string[] = [];
    try {
      features = JSON.parse(String(r.features_json || "[]"));
    } catch {
      features = [];
    }
    return {
      id: String(r.id) as SaasPlanConfig["id"],
      name: String(r.name),
      priceMyr: Number(r.price_myr),
      yearlyPriceMyr: Number(r.yearly_price_myr ?? 0),
      description: String(r.description ?? ""),
      features,
      highlight: Boolean(r.highlight),
    };
  });
}

export async function upsertSaasPlan(plan: SaasPlanConfig): Promise<SaasPlanConfig[]> {
  const db = await getDb();
  const sortOrder =
    plan.id === "trial"
      ? 0
      : plan.id === "starter"
        ? 1
        : plan.id === "pro"
          ? 2
          : 3;
  await db.execute({
    sql: `INSERT INTO saas_plans (id, name, price_myr, yearly_price_myr, description, features_json, highlight, sort_order)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            price_myr = excluded.price_myr,
            yearly_price_myr = excluded.yearly_price_myr,
            description = excluded.description,
            features_json = excluded.features_json,
            highlight = excluded.highlight`,
    args: [
      plan.id,
      plan.name.trim(),
      Math.max(0, Number(plan.priceMyr) || 0),
      plan.id === "trial" ? 0 : Math.max(0, Number(plan.yearlyPriceMyr) || 0),
      plan.description.trim(),
      JSON.stringify(plan.features.filter(Boolean)),
      plan.highlight ? 1 : 0,
      sortOrder,
    ],
  });
  return getSaasPlans();
}

export async function updateShopByPlatformAdmin(
  slug: string,
  input: {
    plan?: "trial" | "starter" | "pro" | "enterprise" | "lifetime";
    subscriptionStatus?: "pending" | "active";
    nextBillingAt?: number | null;
  }
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  const nextPlan = input.plan ?? String(shopRow.plan);

  if (input.plan) {
    if (input.plan === "lifetime") {
      await db.execute({
        sql: `UPDATE shops
              SET plan = 'lifetime',
                  subscription_status = 'active',
                  trial_ends_at = NULL,
                  next_billing_at = NULL,
                  renewal_reminded_at = NULL
              WHERE slug = ?`,
        args: [slug],
      });
      return;
    }
    await db.execute({
      sql: "UPDATE shops SET plan = ? WHERE slug = ?",
      args: [input.plan, slug],
    });
  }
  if (input.subscriptionStatus) {
    await db.execute({
      sql: "UPDATE shops SET subscription_status = ? WHERE slug = ?",
      args: [input.subscriptionStatus, slug],
    });
    if (
      input.subscriptionStatus === "active" &&
      nextPlan !== "trial" &&
      shopRow.next_billing_at == null &&
      input.nextBillingAt === undefined
    ) {
      await db.execute({
        sql: "UPDATE shops SET next_billing_at = ?, renewal_reminded_at = NULL WHERE slug = ?",
        args: [Date.now() + 30 * 86_400_000, slug],
      });
    }
  }
  if (input.nextBillingAt !== undefined) {
    await db.execute({
      sql: "UPDATE shops SET next_billing_at = ?, renewal_reminded_at = NULL WHERE slug = ?",
      args: [input.nextBillingAt, slug],
    });
  }
}

export async function extendShopBillingByDays(
  slug: string,
  days = 30
): Promise<void> {
  const db = await getDb();
  const shopRow = await getShopRowBySlug(slug);
  const addMs = Math.max(1, Math.round(days)) * 86_400_000;
  if (String(shopRow.plan) === "trial") {
    const current =
      shopRow.trial_ends_at != null ? Number(shopRow.trial_ends_at) : 0;
    const nextTrial = Math.max(Date.now(), current) + addMs;
    await db.execute({
      sql: "UPDATE shops SET trial_ends_at = ?, subscription_status = 'active', renewal_reminded_at = NULL WHERE id = ?",
      args: [nextTrial, Number(shopRow.id)],
    });
  } else {
    const current =
      shopRow.next_billing_at != null ? Number(shopRow.next_billing_at) : 0;
    const nextBilling = Math.max(Date.now(), current) + addMs;
    await db.execute({
      sql: "UPDATE shops SET next_billing_at = ?, subscription_status = 'active', renewal_reminded_at = NULL WHERE id = ?",
      args: [nextBilling, Number(shopRow.id)],
    });
    const normalizedSsm = normalizeSsmNumber(String(shopRow.ssm_number ?? ""));
    if (String(shopRow.plan) === "enterprise" && normalizedSsm) {
      await db.execute({
        sql: `UPDATE shops
              SET next_billing_at = ?, subscription_status = 'active', renewal_reminded_at = NULL
              WHERE ssm_number != ''
                AND REPLACE(REPLACE(UPPER(TRIM(ssm_number)), '-', ''), ' ', '') = ?`,
        args: [nextBilling, normalizedSsm],
      });
    }
  }
}

export async function markRenewalReminded(
  slug: string,
  timestamp = Date.now()
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "UPDATE shops SET renewal_reminded_at = ? WHERE slug = ?",
    args: [timestamp, slug],
  });
}

export async function deleteShopBySlug(slug: string): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: "DELETE FROM shops WHERE slug = ?",
    args: [slug],
  });
}

export interface ToyyibPayConfig {
  secretKey: string;
  categoryCode: string;
  sandbox: boolean;
}

export async function getToyyibPayConfig(): Promise<ToyyibPayConfig> {
  const db = await getDb();
  const res = await db.execute(
    "SELECT key, value FROM platform_config WHERE key IN ('toyyibpay_secret_key', 'toyyibpay_category_code', 'toyyibpay_sandbox')"
  );
  const map = new Map<string, string>();
  for (const r of res.rows) {
    map.set(String(r.key), String(r.value));
  }
  const secretKey =
    map.get("toyyibpay_secret_key") || process.env.TOYYIBPAY_SECRET_KEY || "";
  const categoryCode =
    map.get("toyyibpay_category_code") ||
    process.env.TOYYIBPAY_CATEGORY_CODE ||
    "";
  const sandboxStr =
    map.get("toyyibpay_sandbox") ?? process.env.TOYYIBPAY_SANDBOX ?? "false";

  return {
    secretKey,
    categoryCode,
    sandbox: sandboxStr === "true",
  };
}

export async function saveToyyibPayConfig(input: {
  secretKey?: string;
  categoryCode: string;
  sandbox: boolean;
}): Promise<ToyyibPayConfig> {
  const db = await getDb();
  const current = await getToyyibPayConfig();
  const nextSecret =
    input.secretKey && input.secretKey.trim()
      ? input.secretKey.trim()
      : current.secretKey;

  const entries: [string, string][] = [
    ["toyyibpay_secret_key", nextSecret],
    ["toyyibpay_category_code", input.categoryCode.trim()],
    ["toyyibpay_sandbox", input.sandbox ? "true" : "false"],
  ];

  for (const [k, v] of entries) {
    await db.execute({
      sql: `INSERT INTO platform_config (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      args: [k, v],
    });
  }

  return getToyyibPayConfig();
}

export async function getShowActiveShops(): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: "SELECT value FROM platform_config WHERE key = 'show_active_shops' LIMIT 1",
    args: [],
  });
  return String(res.rows[0]?.value ?? "false") === "true";
}

export async function setShowActiveShops(show: boolean): Promise<boolean> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO platform_config (key, value) VALUES ('show_active_shops', ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [show ? "true" : "false"],
  });
  return show;
}

export interface EmailGatewayConfig {
  apiKey: string;
  emailFrom: string;
  notifyEmail: string;
}

export async function getEmailConfig(): Promise<EmailGatewayConfig> {
  const db = await getDb();
  const res = await db.execute(
    "SELECT key, value FROM platform_config WHERE key IN ('resend_api_key', 'email_from', 'platform_notify_email')"
  );
  const map = new Map<string, string>();
  for (const r of res.rows) {
    map.set(String(r.key), String(r.value));
  }
  const rawFrom =
    map.get("email_from") ||
    process.env.EMAIL_FROM ||
    "Barbers <noreply@barbers.com.my>";
  return {
    apiKey: map.get("resend_api_key") || process.env.RESEND_API_KEY || "",
    emailFrom:
      rawFrom.trim() === "Barbers <onboarding@resend.dev>"
        ? "Barbers <noreply@barbers.com.my>"
        : rawFrom,
    notifyEmail:
      map.get("platform_notify_email") ||
      process.env.PLATFORM_NOTIFY_EMAIL ||
      "barbersinfosys@gmail.com",
  };
}

export async function saveEmailConfig(input: {
  apiKey?: string;
  emailFrom: string;
  notifyEmail?: string;
}): Promise<EmailGatewayConfig> {
  const db = await getDb();
  const current = await getEmailConfig();
  const nextKey =
    input.apiKey && input.apiKey.trim()
      ? input.apiKey.trim()
      : current.apiKey;
  const nextFrom =
    input.emailFrom.trim() || "Barbers <onboarding@resend.dev>";
  const nextNotify =
    input.notifyEmail && input.notifyEmail.trim()
      ? input.notifyEmail.trim()
      : current.notifyEmail;

  for (const [k, v] of [
    ["resend_api_key", nextKey],
    ["email_from", nextFrom],
    ["platform_notify_email", nextNotify],
  ] as const) {
    await db.execute({
      sql: `INSERT INTO platform_config (key, value) VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
      args: [k, v],
    });
  }
  return getEmailConfig();
}

export async function claimWelcomeEmailsSlot(slug: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: "UPDATE shops SET welcome_emails_sent = 1 WHERE slug = ? AND welcome_emails_sent = 0",
    args: [slug],
  });
  return (res.rowsAffected ?? 0) > 0;
}

export async function recordPageVisit(input: {
  path: string;
  source: string;
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  country: string;
  city: string;
  device: string;
  visitorId: string;
}): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO page_visits (
            path, source, referrer, utm_source, utm_medium, utm_campaign,
            country, city, device, visitor_id, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.path,
      input.source,
      input.referrer,
      input.utmSource,
      input.utmMedium,
      input.utmCampaign,
      input.country,
      input.city,
      input.device,
      input.visitorId,
      Date.now(),
    ],
  });
}

function buildBreakdown(
  map: Map<string, { views: number; visitors: Set<string> }>,
  limit = 10
): TrafficBreakdownItem[] {
  return Array.from(map.entries())
    .map(([label, stat]) => ({
      label,
      views: stat.views,
      uniques: stat.visitors.size,
    }))
    .sort((a, b) => b.views - a.views || b.uniques - a.uniques)
    .slice(0, limit);
}

export async function getTrafficAnalytics(days = 30): Promise<TrafficAnalytics> {
  const db = await getDb();
  const clampedDays = Math.min(90, Math.max(1, Math.round(days) || 30));
  const now = Date.now();
  const mytOffsetMs = 8 * 60 * 60 * 1000;
  const mytNow = new Date(now + mytOffsetMs);
  const startOfTodayMs =
    Date.UTC(mytNow.getUTCFullYear(), mytNow.getUTCMonth(), mytNow.getUTCDate()) -
    mytOffsetMs;
  const sinceMs =
    clampedDays === 1 ? startOfTodayMs : now - clampedDays * 86_400_000;
  const queryStart = Math.min(startOfTodayMs, sinceMs);

  const res = await db.execute({
    sql: `SELECT id, path, source, referrer, country, city, device, visitor_id, created_at
          FROM page_visits
          WHERE created_at >= ?
          ORDER BY created_at DESC
          LIMIT 5000`,
    args: [queryStart],
  });

  let todayViews = 0;
  const todayVisitors = new Set<string>();
  let periodViews = 0;
  const periodVisitors = new Set<string>();

  const sourceMap = new Map<string, { views: number; visitors: Set<string> }>();
  const locationMap = new Map<string, { views: number; visitors: Set<string> }>();
  const pageMap = new Map<string, { views: number; visitors: Set<string> }>();
  const deviceMap = new Map<string, { views: number; visitors: Set<string> }>();
  const recent: RecentVisitItem[] = [];

  const bump = (
    map: Map<string, { views: number; visitors: Set<string> }>,
    key: string,
    vid: string
  ) => {
    let entry = map.get(key);
    if (!entry) {
      entry = { views: 0, visitors: new Set<string>() };
      map.set(key, entry);
    }
    entry.views += 1;
    entry.visitors.add(vid);
  };

  for (const r of res.rows) {
    const createdAt = Number(r.created_at);
    const vid = String(r.visitor_id ?? "anon");
    const pathVal = String(r.path ?? "/");
    const sourceVal = String(r.source ?? "Direct") || "Direct";
    const countryVal = String(r.country ?? "Unknown") || "Unknown";
    const cityVal = String(r.city ?? "").trim();
    const deviceVal = String(r.device ?? "Desktop") || "Desktop";
    const locLabel = cityVal ? `${cityVal}, ${countryVal}` : countryVal;

    if (createdAt >= startOfTodayMs) {
      todayViews += 1;
      todayVisitors.add(vid);
    }
    if (createdAt >= sinceMs) {
      periodViews += 1;
      periodVisitors.add(vid);
      bump(sourceMap, sourceVal, vid);
      bump(locationMap, locLabel, vid);
      bump(pageMap, pathVal, vid);
      bump(deviceMap, deviceVal, vid);
      if (recent.length < 20) {
        recent.push({
          id: Number(r.id),
          path: pathVal,
          source: sourceVal,
          referrer: String(r.referrer ?? ""),
          country: countryVal,
          city: cityVal,
          device: deviceVal,
          createdAt,
        });
      }
    }
  }

  return {
    days: clampedDays,
    todayViews,
    todayUniques: todayVisitors.size,
    periodViews,
    periodUniques: periodVisitors.size,
    sources: buildBreakdown(sourceMap, 10),
    locations: buildBreakdown(locationMap, 10),
    pages: buildBreakdown(pageMap, 10),
    devices: buildBreakdown(deviceMap, 5),
    recent,
  };
}

export async function hasRecentPlatformAlert(
  shopSlug: string,
  eventType: string,
  plan: string,
  windowMs = 60_000
): Promise<boolean> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id FROM platform_alerts
          WHERE shop_slug = ? AND event_type = ? AND plan = ? AND created_at >= ?
          LIMIT 1`,
    args: [shopSlug, eventType, plan, Date.now() - windowMs],
  });
  return res.rows.length > 0;
}

export async function recordPlatformAlert(input: {
  eventType: string;
  shopSlug: string;
  shopName: string;
  plan: string;
  billingCycle?: string;
  amountMyr?: number;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  emailSent: boolean;
}): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO platform_alerts (
            event_type, shop_slug, shop_name, plan, billing_cycle, amount_myr,
            owner_name, owner_email, owner_phone, email_sent, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      input.eventType,
      input.shopSlug,
      input.shopName,
      input.plan,
      input.billingCycle ?? "",
      Number(input.amountMyr ?? 0) || 0,
      input.ownerName ?? "",
      input.ownerEmail ?? "",
      input.ownerPhone ?? "",
      input.emailSent ? 1 : 0,
      Date.now(),
    ],
  });
}

export async function listPlatformAlerts(
  limit = 25
): Promise<PlatformAlertRecord[]> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, event_type, shop_slug, shop_name, plan, billing_cycle,
                 amount_myr, owner_name, owner_email, owner_phone, email_sent, created_at
          FROM platform_alerts
          ORDER BY created_at DESC
          LIMIT ?`,
    args: [Math.min(100, Math.max(1, limit))],
  });
  return res.rows.map((r) => ({
    id: Number(r.id),
    eventType: String(r.event_type),
    shopSlug: String(r.shop_slug),
    shopName: String(r.shop_name),
    plan: String(r.plan),
    billingCycle: String(r.billing_cycle ?? ""),
    amountMyr: Number(r.amount_myr ?? 0),
    ownerName: String(r.owner_name ?? ""),
    ownerEmail: String(r.owner_email ?? ""),
    ownerPhone: String(r.owner_phone ?? ""),
    emailSent: Boolean(r.email_sent),
    createdAt: Number(r.created_at),
  }));
}

export interface PaymentAttemptRecord {
  id: number;
  shopSlug: string;
  shopName: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ssmNumber: string;
  plan: string;
  billingCycle: string;
  amountMyr: number;
  billCode: string;
  checkoutUrl: string;
  externalRef: string;
  status: "pending_payment" | "failed" | "paid";
  toyyibpayStatusId: string;
  createdAt: number;
  updatedAt: number;
}

export async function recordPaymentAttempt(input: {
  shopSlug: string;
  shopName: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerPhone?: string;
  ssmNumber?: string;
  plan: string;
  billingCycle: "monthly" | "yearly";
  amountMyr: number;
  billCode: string;
  checkoutUrl: string;
  externalRef?: string;
}): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.execute({
    sql: `INSERT INTO payment_attempts (
            shop_slug, shop_name, owner_name, owner_email, owner_phone, ssm_number,
            plan, billing_cycle, amount_myr, bill_code, checkout_url, external_ref,
            status, toyyibpay_status_id, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_payment', '', ?, ?)`,
    args: [
      input.shopSlug,
      input.shopName,
      input.ownerName ?? "",
      input.ownerEmail ?? "",
      input.ownerPhone ?? "",
      input.ssmNumber ?? "",
      input.plan,
      input.billingCycle,
      Number(input.amountMyr ?? 0) || 0,
      input.billCode,
      input.checkoutUrl,
      input.externalRef ?? "",
      now,
      now,
    ],
  });
}

export async function updatePaymentAttemptStatus(
  billCode: string,
  status: "pending_payment" | "failed" | "paid",
  toyyibpayStatusId = ""
): Promise<void> {
  if (!billCode) return;
  const db = await getDb();
  await db.execute({
    sql: `UPDATE payment_attempts
          SET status = ?, toyyibpay_status_id = ?, updated_at = ?
          WHERE bill_code = ?`,
    args: [status, toyyibpayStatusId, Date.now(), billCode],
  });
}

export async function listPaymentAttempts(
  limit = 50
): Promise<PaymentAttemptRecord[]> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, shop_slug, shop_name, owner_name, owner_email, owner_phone,
                 ssm_number, plan, billing_cycle, amount_myr, bill_code, checkout_url,
                 external_ref, status, toyyibpay_status_id, created_at, updated_at
          FROM payment_attempts
          ORDER BY updated_at DESC
          LIMIT ?`,
    args: [Math.min(100, Math.max(1, limit))],
  });
  return res.rows.map((r) => {
    const rawStatus = String(r.status ?? "pending_payment");
    const status: "pending_payment" | "failed" | "paid" =
      rawStatus === "paid"
        ? "paid"
        : rawStatus === "failed"
          ? "failed"
          : "pending_payment";
    return {
      id: Number(r.id),
      shopSlug: String(r.shop_slug),
      shopName: String(r.shop_name),
      ownerName: String(r.owner_name ?? ""),
      ownerEmail: String(r.owner_email ?? ""),
      ownerPhone: String(r.owner_phone ?? ""),
      ssmNumber: String(r.ssm_number ?? ""),
      plan: String(r.plan),
      billingCycle: String(r.billing_cycle ?? "monthly"),
      amountMyr: Number(r.amount_myr ?? 0),
      billCode: String(r.bill_code),
      checkoutUrl: String(r.checkout_url ?? ""),
      externalRef: String(r.external_ref ?? ""),
      status,
      toyyibpayStatusId: String(r.toyyibpay_status_id ?? ""),
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
    };
  });
}

export async function getLatestPaidReceiptForShop(
  slug: string
): Promise<PaymentAttemptRecord | null> {
  const db = await getDb();
  const res = await db.execute({
    sql: `SELECT id, shop_slug, shop_name, owner_name, owner_email, owner_phone,
                 ssm_number, plan, billing_cycle, amount_myr, bill_code, checkout_url,
                 external_ref, status, toyyibpay_status_id, created_at, updated_at
          FROM payment_attempts
          WHERE shop_slug = ? AND status = 'paid'
          ORDER BY updated_at DESC
          LIMIT 1`,
    args: [slug],
  });
  const r = res.rows[0];
  if (!r) return null;
  return {
    id: Number(r.id),
    shopSlug: String(r.shop_slug),
    shopName: String(r.shop_name),
    ownerName: String(r.owner_name ?? ""),
    ownerEmail: String(r.owner_email ?? ""),
    ownerPhone: String(r.owner_phone ?? ""),
    ssmNumber: String(r.ssm_number ?? ""),
    plan: String(r.plan),
    billingCycle: String(r.billing_cycle ?? "monthly"),
    amountMyr: Number(r.amount_myr ?? 0),
    billCode: String(r.bill_code),
    checkoutUrl: String(r.checkout_url ?? ""),
    externalRef: String(r.external_ref ?? ""),
    status: "paid",
    toyyibpayStatusId: String(r.toyyibpay_status_id ?? "1"),
    createdAt: Number(r.created_at),
    updatedAt: Number(r.updated_at),
  };
}
