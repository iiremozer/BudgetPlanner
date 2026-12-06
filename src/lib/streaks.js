// Seriyi canlı tutan hesaplar. Hepsi saf: kayıtlardan türetilir, ayrıca
// saklanan bir sayaç yok — iki cihaz da aynı kayıtlardan aynı seriyi görür.
//
// Dondurma (freeze): kesintisiz her 7 günde bir hak kazanılır, en çok 2
// birikir. Kaçırılan gün varsa ve elde hak varsa o gün kendiliğinden
// "donmuş" sayılır, seri kırılmaz. Donmuş gün seriye gün eklemez, yalnızca
// köprü olur. Seri bir kez kırılırsa birikmiş haklar da gider.

import { dayKey } from './savings.js';

export const FREEZE_EVERY = 7;
export const MAX_FREEZES = 2;
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 180, 365];

/** Akşam bu saatten sonra bugün kayıt yoksa seri "tehlikede" sayılır. */
export const AT_RISK_HOUR = 18;

function addDays(date, delta) {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + delta);
  return next;
}

function startOfDay(value) {
  const d = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  d.setHours(12, 0, 0, 0); // öğlen: yaz saati geçişinde gün kaymasın
  return d;
}

function activeDaySet(entries = []) {
  const days = new Set();
  for (const entry of entries) {
    const key = dayKey(entry?.at);
    if (key) days.add(key);
  }
  return days;
}

/**
 * Serinin tam durumu.
 *  current   — bugünkü seri (bugün henüz kayıt yoksa dünkü haliyle)
 *  best      — şimdiye kadarki en uzun seri (dondurmalarla birlikte)
 *  freezes   — elde kalan dondurma hakkı
 *  frozen    — dondurulmuş günlerin anahtarları
 *  loggedToday, atRisk
 */
export function streakState(entries = [], now = new Date()) {
  const days = activeDaySet(entries);
  const empty = {
    current: 0,
    best: 0,
    freezes: 0,
    frozen: [],
    loggedToday: false,
    atRisk: false,
  };
  if (days.size === 0) return empty;

  const today = dayKey(now);
  const first = [...days].sort()[0];
  const end = startOfDay(now);
  let cursor = startOfDay(`${first}T12:00:00`);
  // Gelecek tarihli kayıt (saat ayarı bozuk cihaz) sonsuz döngü yapmasın.
  if (cursor > end) cursor = new Date(end.getTime());

  let run = 0;
  let activeRun = 0;
  let freezes = 0;
  let best = 0;
  let frozen = [];

  while (cursor <= end) {
    const key = dayKey(cursor);
    if (days.has(key)) {
      run += 1;
      activeRun += 1;
      if (activeRun % FREEZE_EVERY === 0 && freezes < MAX_FREEZES) freezes += 1;
    } else if (key !== today) {
      if (run > 0 && freezes > 0) {
        freezes -= 1;
        frozen.push(key);
      } else {
        run = 0;
        activeRun = 0;
        freezes = 0;
        frozen = [];
      }
    }
    if (run > best) best = run;
    cursor = addDays(cursor, 1);
  }

  const loggedToday = days.has(today);
  const hour = (now instanceof Date ? now : new Date(now)).getHours();
  return {
    current: run,
    best,
    freezes,
    frozen,
    loggedToday,
    atRisk: run > 0 && !loggedToday && hour >= AT_RISK_HOUR,
  };
}

/** Sıradaki eşik ve ona ne kadar kaldığı. Hepsi geçildiyse null. */
export function nextStreakMilestone(current) {
  const target = STREAK_MILESTONES.find((m) => m > current);
  if (!target) return null;
  const previous = [...STREAK_MILESTONES].reverse().find((m) => m <= current) ?? 0;
  return {
    target,
    left: target - current,
    ratio: (current - previous) / (target - previous),
  };
}

/** Bir kayıttan sonra yeni bir eşiğe ulaşıldıysa o eşik, yoksa null. */
export function milestoneReached(before, after) {
  if (after <= before) return null;
  return STREAK_MILESTONES.find((m) => m > before && m <= after) ?? null;
}

/** Bu seriyle yeni bir dondurma hakkı kazanıldı mı. */
export function freezeEarned(before, after) {
  return after > before && after % FREEZE_EVERY === 0;
}

/**
 * Birlikte seri: paylaşılan hedeflerde hem senin hem de en az bir başkasının
 * kayıt girdiği ardışık günler. Dondurma yok — bu ikinizin ortak işi.
 * Bugün daha ikiniz de yazmadıysa dünden geriye sayılır.
 */
export function togetherStreak(entries = [], sharedGoalIds = [], myName, now = new Date()) {
  const ids = new Set(sharedGoalIds);
  const me = (myName ?? '').trim();
  if (!me || ids.size === 0) return 0;

  const mine = new Set();
  const theirs = new Set();
  for (const e of entries) {
    if (!ids.has(e?.goalId)) continue;
    const key = dayKey(e.at);
    if (!key) continue;
    const by = (e.by ?? '').trim();
    if (by === me) mine.add(key);
    else theirs.add(key);
  }
  const both = (key) => mine.has(key) && theirs.has(key);

  let cursor = startOfDay(now);
  if (!both(dayKey(cursor))) cursor = addDays(cursor, -1);
  let count = 0;
  while (both(dayKey(cursor))) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}
