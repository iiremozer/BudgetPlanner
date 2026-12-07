// Hangi bildirimin ne zaman kurulacağına karar veren saf katman.
// Bildirim göndermek native tarafın işi; buradaki tek iş karar vermek,
// böylece test edilebiliyor.
//
// Önemli sınır: yerel bildirimler yalnızca bu cihazdaki durumu bilir.
// "Eşin hedefe para ekledi" bildirimi sunucudan itilmek zorunda, bu yüzden
// burada yok — onu ancak push altyapısı kurulunca ekleyebiliriz.

import { formatMoney } from './money.js';
import { pendingAmount, daysWaiting, shouldPrompt } from './transfers.js';
import { totalSaved } from './savings.js';
import { dayKey } from './savings.js';
import { streakState } from './streaks.js';
import { habitsToday } from './habits.js';

export const NOTIFICATION_IDS = {
  transfer: 1,
  weekly: 2,
  streak: 3,
  // Alışkanlık hatırlatmaları 100'den başlar: bugün 100, yarın 101 … 106.
  habitBase: 100,
};

/** Alışkanlık bildirimindeki "Log it" düğmesinin tür kimliği. */
export const HABIT_ACTION_TYPE = 'habit-reminder';
/** Kaç gün ilerisi kurulur: uygulama birkaç gün açılmasa da hatırlatma gelsin. */
export const HABIT_DAYS_AHEAD = 7;
export const DEFAULT_HABIT_HOUR = 19;

/** Seri hatırlatmasının saati. */
export const STREAK_REMINDER_HOUR = 20;

export function defaultNotificationSettings() {
  return { transfers: false, weekly: false, streak: false, habits: false, habitHour: DEFAULT_HABIT_HOUR };
}

export function cleanNotificationSettings(raw) {
  const base = defaultNotificationSettings();
  if (!raw || typeof raw !== 'object') return base;
  return {
    transfers: raw.transfers === true,
    weekly: raw.weekly === true,
    streak: raw.streak === true,
    habits: raw.habits === true,
    habitHour:
      Number.isInteger(raw.habitHour) && raw.habitHour >= 6 && raw.habitHour <= 23
        ? raw.habitHour
        : DEFAULT_HABIT_HOUR,
  };
}

/** Bir sonraki belirli gün ve saat. Bugün o gün ve saat geçmişse haftaya atar. */
export function nextWeekday(now, weekday, hour) {
  const base = now instanceof Date ? new Date(now.getTime()) : new Date(now);
  if (Number.isNaN(base.getTime())) return null;

  const target = new Date(base.getTime());
  target.setHours(hour, 0, 0, 0);

  let delta = (weekday - target.getDay() + 7) % 7;
  if (delta === 0 && target.getTime() <= base.getTime()) delta = 7;
  target.setDate(target.getDate() + delta);
  return target;
}

/** Bu haftaki (son yedi gün) kayıtların toplamı. */
export function thisWeekTotal(entries = [], now = new Date()) {
  const end = now instanceof Date ? now : new Date(now);
  const cutoff = new Date(end.getTime());
  cutoff.setDate(cutoff.getDate() - 6);
  const from = dayKey(cutoff);

  return totalSaved(entries.filter((e) => {
    const key = dayKey(e?.at);
    return key && key >= from;
  }));
}

/**
 * Kurulacak bildirimlerin listesi. Her çağrıda baştan hesaplanır;
 * native taraf önce hepsini iptal edip bunları kurar.
 */
export function planNotifications(state, now = new Date()) {
  const settings = cleanNotificationSettings(state?.notifications);
  const entries = state?.entries ?? [];
  const transfers = state?.transfers ?? [];
  const currency = state?.currency ?? 'GBP';
  const plan = [];

  if (settings.transfers && shouldPrompt(entries, transfers, now)) {
    const pending = pendingAmount(entries, transfers);
    const days = daysWaiting(entries, transfers, now);
    plan.push({
      id: NOTIFICATION_IDS.transfer,
      title: 'Still in your current account',
      body: `${formatMoney(pending, currency)} has been waiting ${days} days. Move it across when you get a minute.`,
      at: nextWeekday(now, 0, 18),
    });
  }

  if (settings.weekly) {
    const week = thisWeekTotal(entries, now);
    plan.push({
      id: NOTIFICATION_IDS.weekly,
      title: 'Your week',
      body:
        week > 0
          ? `You put ${formatMoney(week, currency)} aside this week. Nice.`
          : 'Nothing logged this week. One skipped coffee is a start.',
      at: nextWeekday(now, 0, 18),
    });
  }

  // Seri hatırlatması: bugün yazıldıysa yarın akşama, yazılmadıysa bu
  // akşama kurulur. Kayıt girildiğinde plan baştan kurulduğu için gereksiz
  // olanı kendiliğinden iptal olur.
  if (settings.streak) {
    const s = streakState(entries, now);
    const at = new Date(now instanceof Date ? now.getTime() : now);
    at.setHours(STREAK_REMINDER_HOUR, 0, 0, 0);
    if (s.loggedToday) at.setDate(at.getDate() + 1);
    // Saat geçtiyse ve bugün yazılmadıysa geç kalmış bir hatırlatma kurmuyoruz.
    if (s.current > 0 && at > now) {
      plan.push({
        id: NOTIFICATION_IDS.streak,
        title: `Keep your ${s.current}-day streak`,
        body:
          s.freezes > 0
            ? 'Nothing logged yet today. A freeze would cover it, but why spend one?'
            : 'Nothing logged yet today. One skipped coffee keeps it going.',
        at,
      });
    }
  }

  if (settings.habits) plan.push(...planHabitReminders(state, settings.habitHour, now));

  return plan;
}

function habitLabel(habit) {
  return `${habit.emoji ? `${habit.emoji} ` : ''}${habit.note || 'Habit'}`;
}

/**
 * Önümüzdeki günlerin alışkanlık hatırlatmaları. Bugün için yalnızca
 * henüz işaretlenmemiş ve atlanmamış olanlar; ileri günler için o gün
 * vadesi olanlar. Hiçbiri yoksa o güne bildirim kurulmaz.
 */
export function planHabitReminders(state, hour = DEFAULT_HABIT_HOUR, now = new Date()) {
  const habits = state?.habits ?? [];
  if (habits.length === 0) return [];
  const entries = state?.entries ?? [];
  const skips = state?.habitSkips ?? {};
  const currency = state?.currency ?? 'GBP';
  const base = now instanceof Date ? now : new Date(now);
  const out = [];

  for (let offset = 0; offset < HABIT_DAYS_AHEAD; offset += 1) {
    const day = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset, 12);
    const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, 0, 0, 0);
    if (at <= base) continue;
    // İleri günlerde kayıt ve atlama henüz yok; bugünküler hesaba katılır.
    const list = offset === 0 ? habitsToday(habits, entries, skips, day) : habitsToday(habits, [], {}, day);
    const due = list.filter((x) => x.status === 'due').map((x) => x.habit);
    if (due.length === 0) continue;

    const one = due.length === 1;
    out.push({
      id: NOTIFICATION_IDS.habitBase + offset,
      title: one
        ? `${habitLabel(due[0])} · ${formatMoney(due[0].amount, currency)}`
        : `${due.length} habits today`,
      body: one
        ? 'Skipped it today? Log it without opening the app.'
        : `${due.map((h) => habitLabel(h)).join(', ')} — log them in one tap.`,
      at,
      actionTypeId: HABIT_ACTION_TYPE,
      extra: { kind: 'habits', day: dayKey(day), habitIds: due.map((h) => h.id) },
    });
  }
  return out;
}

/**
 * Bildirimdeki "Log it" basılınca girilecek alışkanlıklar: o gün için hâlâ
 * girilmemiş olanlar. Bildirim geç açılsa da kayıt bildirimin gününe yazılır;
 * iki kez basılırsa ikinci seferde bir şey girilmez.
 */
export function habitsToLogFromAction(state, extra) {
  if (!extra || extra.kind !== 'habits' || !Array.isArray(extra.habitIds)) return [];
  const ids = new Set(extra.habitIds);
  const done = new Set(
    (state?.entries ?? [])
      .filter((e) => e?.habitId && dayKey(e.at) === extra.day)
      .map((e) => e.habitId)
  );
  return (state?.habits ?? []).filter((h) => ids.has(h.id) && !done.has(h.id));
}
