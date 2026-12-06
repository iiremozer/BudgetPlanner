// Tekrarlayan kazançlar: "her hafta içi kahve almıyorum". Kural yalnızca
// hatırlatır; kayıt yine dokunuşla girilir. Kendiliğinden yazsaydık seri
// de kendiliğinden uzar, anlamını yitirirdi.
//
// Kurallar cihaza özeldir (kişinin kendi alışkanlığı). Ürettikleri kayıtlar
// ise sıradan kayıtlardır; paylaşılan hedefe giderse karşı taraf da görür.

import { dayKey } from './savings.js';

export const SCHEDULES = {
  daily: { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  weekdays: { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  weekends: { label: 'Weekends', days: [0, 6] },
};

export function isSchedule(id) {
  return Object.prototype.hasOwnProperty.call(SCHEDULES, id);
}

export function cleanHabit(raw, goalIds) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  const amount = Number.isFinite(raw.amount) ? Math.round(raw.amount) : null;
  if (!id || amount === null || amount <= 0) return null;
  if (!isSchedule(raw.schedule)) return null;
  const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 80) : '';
  return {
    id,
    amount,
    note,
    emoji: typeof raw.emoji === 'string' && raw.emoji ? raw.emoji : null,
    goalId: typeof raw.goalId === 'string' && goalIds?.has(raw.goalId) ? raw.goalId : null,
    schedule: raw.schedule,
    createdAt:
      typeof raw.createdAt === 'string' && !Number.isNaN(new Date(raw.createdAt).getTime())
        ? raw.createdAt
        : new Date(0).toISOString(),
  };
}

/** "Bugün atla" işaretleri: kural kimliği → gün anahtarı. Yalnızca son gün tutulur. */
export function cleanHabitSkips(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [id, key] of Object.entries(raw)) {
    if (id && typeof key === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(key)) out[id] = key;
  }
  return out;
}

export function isDueOn(habit, date) {
  const d = date instanceof Date ? date : new Date(date);
  return SCHEDULES[habit?.schedule]?.days.includes(d.getDay()) ?? false;
}

function doneOn(habit, entries, key) {
  return entries.some((e) => e?.habitId === habit.id && dayKey(e.at) === key);
}

/**
 * Kural kaç vadeli günü art arda tuttu. Vadesi olmayan günler atlanır
 * (hafta sonu hafta içi serisini bozmaz). Bugün henüz yapılmadıysa
 * dünden geriye bakılır. Çok eski kayıtlara inmemek için sınır var.
 */
export function habitRun(habit, entries = [], now = new Date()) {
  const mine = entries.filter((e) => e?.habitId === habit.id);
  if (mine.length === 0) return 0;
  const keys = new Set(mine.map((e) => dayKey(e.at)));

  const cursor = new Date(now instanceof Date ? now.getTime() : now);
  cursor.setHours(12, 0, 0, 0);
  if (!keys.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  let run = 0;
  for (let i = 0; i < 400; i += 1) {
    if (isDueOn(habit, cursor)) {
      if (!keys.has(dayKey(cursor))) break;
      run += 1;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return run;
}

/**
 * Bugünün listesi. Her kural için durum:
 *  due     — bugün vadesi var, henüz girilmedi
 *  done    — bugün girildi
 *  skipped — bugün "olmadı" denildi
 *  rest    — bugün vadesi yok
 * Vadesi olanlar üstte.
 */
export function habitsToday(habits = [], entries = [], skips = {}, now = new Date()) {
  const key = dayKey(now);
  const order = { due: 0, done: 1, skipped: 2, rest: 3 };
  return habits
    .map((habit) => {
      let status = 'rest';
      if (doneOn(habit, entries, key)) status = 'done';
      else if (isDueOn(habit, now)) status = skips[habit.id] === key ? 'skipped' : 'due';
      return { habit, status, run: habitRun(habit, entries, now) };
    })
    .sort((a, b) => order[a.status] - order[b.status]);
}

/** Aynı kural zaten var mı (aynı not, tutar, takvim). Çift kural açılmasın. */
export function sameHabit(a, b) {
  return (
    a.amount === b.amount &&
    a.schedule === b.schedule &&
    (a.note ?? '').toLowerCase() === (b.note ?? '').toLowerCase() &&
    (a.goalId ?? null) === (b.goalId ?? null)
  );
}
