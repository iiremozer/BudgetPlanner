// Aylık özet: bir takvim ayında ne oldu, bir önceki aya göre nasıl.

import { dayKey, totalSaved } from './savings.js';
import { contributorTotals } from './contributions.js';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** "2026-11" biçiminde ay anahtarı. */
export function monthKey(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}

export function monthLabel(key, now = new Date()) {
  const [y, m] = key.split('-').map(Number);
  const name = MONTHS[m - 1];
  return y === now.getFullYear() ? name : `${name} ${y}`;
}

function inMonth(entries, key) {
  return entries.filter((e) => monthKey(e?.at) === key);
}

/** Kayıtların "ne" olduğu: hazır kalıp emojisi ya da not. Boşsa null. */
function whatOf(entry) {
  const note = (entry.note ?? '').trim();
  if (!note && !entry.emoji) return null;
  return { key: `${entry.emoji ?? ''}|${note.toLowerCase()}`, emoji: entry.emoji, label: note };
}

export function monthSummary(entries = [], key, { goals = [], generalName = '' } = {}) {
  const items = inMonth(entries, key);
  const total = totalSaved(items);
  const prevTotal = totalSaved(inMonth(entries, shiftMonth(key, -1)));

  const byDay = new Map();
  const byWhat = new Map();
  const byGoal = new Map();
  for (const e of items) {
    const day = dayKey(e.at);
    byDay.set(day, (byDay.get(day) ?? 0) + e.amount);

    const what = whatOf(e);
    if (what) {
      const cur = byWhat.get(what.key) ?? { ...what, total: 0, count: 0 };
      cur.total += e.amount;
      cur.count += 1;
      byWhat.set(what.key, cur);
    }

    const g = e.goalId ?? '';
    byGoal.set(g, (byGoal.get(g) ?? 0) + e.amount);
  }

  let bestDay = null;
  for (const [day, sum] of byDay) {
    if (!bestDay || sum > bestDay.total) bestDay = { day, total: sum };
  }

  const top = [...byWhat.values()].sort((a, b) => b.total - a.total || b.count - a.count)[0] ?? null;

  const goalNames = new Map(goals.map((g) => [g.id, `${g.emoji ?? ''} ${g.name}`.trim()]));
  const goalsSplit = [...byGoal.entries()]
    .map(([id, sum]) => ({ name: id ? goalNames.get(id) ?? 'A goal' : `💰 ${generalName}`, total: sum }))
    .sort((a, b) => b.total - a.total);

  // Kişi dağılımı: contributorTotals hedef kimliğiyle süzüyor; tüm ay için
  // her kaydı aynı sahte hedefe bağlayıp ondan yararlanıyoruz.
  const people = contributorTotals(
    items.map((e) => ({ ...e, goalId: '*' })),
    '*'
  );

  const [y, m] = key.split('-').map(Number);
  return {
    key,
    total,
    count: items.length,
    activeDays: byDay.size,
    daysInMonth: new Date(y, m, 0).getDate(),
    bestDay,
    top,
    prevTotal,
    change: prevTotal > 0 ? (total - prevTotal) / prevTotal : null,
    goals: goalsSplit,
    people,
  };
}

/** En eski kayıttan bu aya kadar ay anahtarları, yeniden eskiye. */
export function monthRange(entries = [], now = new Date()) {
  const current = monthKey(now);
  let oldest = current;
  for (const e of entries) {
    const k = monthKey(e?.at);
    if (k && k < oldest) oldest = k;
  }
  const out = [];
  for (let k = current; k >= oldest; k = shiftMonth(k, -1)) out.push(k);
  return out;
}

/**
 * Ayın ilk haftasında geçen ayın özeti bir kez gösterilir.
 * Gösterilecek ay anahtarı, ya da null.
 */
export function recapDue(entries = [], recapSeen, now = new Date()) {
  if (now.getDate() > 7) return null;
  const last = shiftMonth(monthKey(now), -1);
  if (recapSeen === last) return null;
  return entries.some((e) => monthKey(e?.at) === last) ? last : null;
}
