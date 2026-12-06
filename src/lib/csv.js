// Tablo programında açılabilen dışa aktarma. Yedek dosyası geri yüklemek
// için; bu ise insanın kendi hesabını yapması için.

import { sortEntriesByDate, dayKey } from './savings.js';
import { formatTime } from './dates.js';

const HEADER = ['Date', 'Time', 'Amount', 'Currency', 'Goal', 'Note', 'By'];

/** Virgül, tırnak ya da satır sonu içeren hücreyi tırnağa alır. */
function cell(value) {
  const text = String(value ?? '');
  // Tablo programları =, +, -, @ ile başlayan hücreyi formül sayıyor.
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Kayıtları eskiden yeniye CSV metnine çevirir. Tutar noktalı ondalıkla, simgesiz. */
export function toCsv(state) {
  const goals = new Map((state?.goals ?? []).map((g) => [g.id, g.name]));
  const general = state?.generalName ?? '';
  const currency = state?.currency ?? 'GBP';
  const rows = sortEntriesByDate(state?.entries ?? [])
    .reverse()
    .map((e) => [
      dayKey(e.at),
      formatTime(e.at),
      (e.amount / 100).toFixed(2),
      currency,
      e.goalId ? goals.get(e.goalId) ?? '' : general,
      e.note ?? '',
      e.by ?? '',
    ]);
  return [HEADER, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
}

export function csvFilename(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const pad = (n) => String(n).padStart(2, '0');
  return `savings-book-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.csv`;
}

