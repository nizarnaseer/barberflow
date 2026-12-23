import {
  getAllShopSlugs,
  getDuePreBookingReminders,
  getShopState,
  markPreBookingReminded,
  recordNotificationLog,
} from "./db";
import { dispatchCustomerNotification } from "./notifications";
import { broadcastShopUpdate } from "./events";

const globalForWorker = globalThis as unknown as {
  __preBookReminderTimer?: ReturnType<typeof setInterval>;
};

export async function runPreBookingRemindersForShop(
  slug: string
): Promise<number> {
  const due = await getDuePreBookingReminders(slug);
  if (due.length === 0) return 0;

  const state = await getShopState(slug);
  let sentCount = 0;

  for (const item of due) {
    const label =
      item.tier === "3h"
        ? "in 3 hours"
        : item.tier === "1h"
          ? "in 1 hour"
          : "in 30 minutes";
    const eventType =
      item.tier === "3h"
        ? "prebook_3h"
        : item.tier === "1h"
          ? "prebook_1h"
          : "prebook_30m";

    const when = new Date(item.scheduledAt).toLocaleTimeString("en-MY", {
      timeStyle: "short",
    });

    const msg = `Reminder from ${state.settings.shopName}: Hi ${item.customerName} (#${item.ticketCode}), your haircut appointment is ${label} (${when}). See you soon!`;

    const res = await dispatchCustomerNotification({
      phone: item.customerPhone,
      message: msg,
    });

    await recordNotificationLog(slug, {
      customerName: item.customerName,
      customerPhone: item.customerPhone,
      channel: res.channel,
      eventType,
      message: msg,
      status: res.status,
    });
    await markPreBookingReminded(item.bookingId, item.tier);
    sentCount++;
  }

  if (sentCount > 0) {
    broadcastShopUpdate(slug, "prebook_reminders_sent");
  }
  return sentCount;
}

export function ensurePreBookReminderWorker(): void {
  if (globalForWorker.__preBookReminderTimer) return;
  globalForWorker.__preBookReminderTimer = setInterval(async () => {
    try {
      const slugs = await getAllShopSlugs();
      for (const slug of slugs) {
        await runPreBookingRemindersForShop(slug);
      }
    } catch {
      // Ignore background tick errors
    }
  }, 60_000);
}
