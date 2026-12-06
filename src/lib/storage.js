import { DEFAULT_CURRENCY, isCurrencyCode } from './money.js';
import { isPeriod, DEFAULT_PERIOD } from './pace.js';
import { emptyDeleted } from './sync.js';
import { isColorId, colorForEmoji, isAccentId, DEFAULT_ACCENT, isTheme } from './colors.js';
import { cleanBankLink } from './banklink.js';
import { cleanNotificationSettings, defaultNotificationSettings } from './notifications.js';
import { cleanHabit, cleanHabitSkips } from './habits.js';

export const STORAGE_KEY = 'ortak-birikim-defteri:v1';

/** Hedefe bağlanmamış kayıtların toplandığı kavanozun varsayılan adı. */
export const DEFAULT_GENERAL_NAME = 'Everyday pot';

export function makeId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export function defaultState() {
  return {
    version: 2,
    currency: DEFAULT_CURRENCY,
    currencyAt: null,
    generalName: DEFAULT_GENERAL_NAME,
    goals: [],
    entries: [],
    deleted: emptyDeleted(),
    transfers: [],
    member: null,
    bankLink: null,
    seen: {},
    celebrated: {},
    theme: 'system',
    accent: DEFAULT_ACCENT,
    notifications: defaultNotificationSettings(),
    habits: [],
    habitSkips: {},
    recapSeen: null,
  };
}

/**
 * Paylaşılan her hedefi en son ne zaman görüntülediğin. Cihaza özeldir —
 * "eşin ne eklemiş" rozetini doğru göstermek için gerekiyor, karşı tarafı
 * ilgilendirmiyor, o yüzden paylaşıma dahil değil.
 */
function cleanSeen(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [goalId, value] of Object.entries(raw)) {
    if (typeof goalId !== 'string' || !goalId) continue;
    if (typeof value !== 'string') continue;
    if (Number.isNaN(new Date(value).getTime())) continue;
    out[goalId] = value;
  }
  return out;
}

/** Gerçekten birikim hesabına aktarıldığı onaylanan tutarlar. */
function cleanTransfer(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  const amount = Number.isFinite(raw.amount) ? Math.round(raw.amount) : null;
  const at = typeof raw.at === 'string' && !Number.isNaN(new Date(raw.at).getTime()) ? raw.at : null;
  if (!id || amount === null || amount <= 0 || !at) return null;
  return { id, amount, at };
}

/** Bu cihazın defterdeki kimliği. Ad ortak deftere yazılır, kimlik cihazda kalır. */
function cleanMember(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
  return id && name ? { id, name } : null;
}

/** Bir hedefin paylaşım kodu. Kodu bilen herkes o hedefe erişir. */
function cleanShare(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const code = typeof raw.code === 'string' ? raw.code.trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{8,24}$/.test(code)) return null;
  // published: bu kod sunucuda bir kez gerçekten yazıldı mı. Sunucu sonradan
  // "yok" derse, bu bayrak sayesinde bunu "karşı taraf sildi" diye okuyabiliyoruz;
  // yeni kurulan bir paylaşımın ilk yazımıyla karıştırmıyoruz.
  return raw.published === true ? { code, published: true } : { code };
}

function cleanGoal(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!id || !name) return null;
  const target = Number.isFinite(raw.target) ? Math.max(0, Math.round(raw.target)) : 0;

  let plan = null;
  const rawPlan = raw.plan;
  if (rawPlan && typeof rawPlan === 'object' && Number.isFinite(rawPlan.perPeriod) && rawPlan.perPeriod > 0) {
    plan = {
      perPeriod: Math.round(rawPlan.perPeriod),
      period: isPeriod(rawPlan.period) ? rawPlan.period : DEFAULT_PERIOD,
    };
    // Planın başladığı an: "plana göre ileride/geride" buradan ölçülür.
    if (typeof rawPlan.since === 'string' && !Number.isNaN(new Date(rawPlan.since).getTime())) {
      plan.since = rawPlan.since;
    }
  }

  // Kullanıcı kendi simgesini yazabiliyor; uzunluğu sınırlıyoruz ki
  // deftere paragraf kaçmasın.
  const rawEmoji = typeof raw.emoji === 'string' ? raw.emoji.trim() : '';
  const emoji = rawEmoji ? [...rawEmoji].slice(0, 4).join('') : '🎯';

  return {
    id,
    name,
    emoji,
    // Kendi rengi "#rrggbb" olarak saklanır; küçük harfe indiriyoruz ki
    // karşılaştırmalar tutarlı olsun.
    color: isColorId(raw.color) ? String(raw.color).toLowerCase() : colorForEmoji(emoji),
    target,
    plan,
    order: Number.isFinite(raw.order) ? Math.max(0, Math.round(raw.order)) : null,
    share: cleanShare(raw.share),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date(0).toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
  };
}

function cleanEntry(raw, goalIds) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && raw.id ? raw.id : null;
  const amount = Number.isFinite(raw.amount) ? Math.round(raw.amount) : null;
  if (!id || amount === null || amount <= 0) return null;
  const at = typeof raw.at === 'string' && !Number.isNaN(new Date(raw.at).getTime())
    ? raw.at
    : null;
  if (!at) return null;
  const goalId = typeof raw.goalId === 'string' && goalIds.has(raw.goalId) ? raw.goalId : null;
  return {
    id,
    amount,
    at,
    goalId,
    emoji: typeof raw.emoji === 'string' && raw.emoji ? raw.emoji : null,
    // Tekrarlayan bir kuraldan girildiyse o kuralın kimliği.
    habitId: typeof raw.habitId === 'string' && raw.habitId ? raw.habitId : null,
    by: typeof raw.by === 'string' ? raw.by.trim().slice(0, 24) : '',
    note: typeof raw.note === 'string' ? raw.note.trim() : '',
  };
}

/** Dışarıdan gelen her veriyi güvenli hale getirir; bozuk kayıtlar sessizce düşer. */
export function normalizeState(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;

  const currency = isCurrencyCode(raw.currency) ? raw.currency : base.currency;
  const goals = Array.isArray(raw.goals) ? raw.goals.map(cleanGoal).filter(Boolean) : [];
  const goalIds = new Set(goals.map((g) => g.id));
  const entries = Array.isArray(raw.entries)
    ? raw.entries.map((e) => cleanEntry(e, goalIds)).filter(Boolean)
    : [];

  const deleted = {
    entries: Array.isArray(raw.deleted?.entries)
      ? raw.deleted.entries.filter((id) => typeof id === 'string' && id)
      : [],
    goals: Array.isArray(raw.deleted?.goals)
      ? raw.deleted.goals.filter((id) => typeof id === 'string' && id)
      : [],
  };

  return {
    version: 2,
    currency,
    currencyAt: typeof raw.currencyAt === 'string' ? raw.currencyAt : null,
    generalName:
      typeof raw.generalName === 'string' && raw.generalName.trim()
        ? raw.generalName.trim().slice(0, 40)
        : DEFAULT_GENERAL_NAME,
    goals,
    entries,
    deleted,
    transfers: Array.isArray(raw.transfers)
      ? raw.transfers.map(cleanTransfer).filter(Boolean)
      : [],
    member: cleanMember(raw.member),
    // Cihaza özeldir: paylaşılan hedeflerle asla sunucuya gitmez.
    bankLink: cleanBankLink(raw.bankLink),
    seen: cleanSeen(raw.seen),
    // Kutlamanın gösterildiği hedefler. Cihaza özel: paylaşılan bir hedefte
    // iki taraf da kendi kutlamasını görsün diye sunucuya gitmiyor.
    celebrated: cleanSeen(raw.celebrated),
    theme: isTheme(raw.theme) ? raw.theme : 'system',
    accent: isAccentId(raw.accent) ? raw.accent : DEFAULT_ACCENT,
    notifications: cleanNotificationSettings(raw.notifications),
    // Alışkanlıklar ve özetin görüldüğü ay cihaza özel; paylaşıma girmez.
    habits: Array.isArray(raw.habits)
      ? raw.habits.map((h) => cleanHabit(h, goalIds)).filter(Boolean)
      : [],
    habitSkips: cleanHabitSkips(raw.habitSkips),
    recapSeen: typeof raw.recapSeen === 'string' && /^\d{4}-\d{2}$/.test(raw.recapSeen) ? raw.recapSeen : null,
  };
}

function resolveStore(store) {
  if (store) return store;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

export function loadState(store) {
  const target = resolveStore(store);
  if (!target) return defaultState();
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveState(state, store) {
  const target = resolveStore(store);
  if (!target) return false;
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(normalizeState(state)));
    return true;
  } catch {
    return false;
  }
}
