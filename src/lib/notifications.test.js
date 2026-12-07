import { describe, it, expect } from 'vitest';
import {
  planNotifications,
  nextWeekday,
  thisWeekTotal,
  cleanNotificationSettings,
  defaultNotificationSettings,
  NOTIFICATION_IDS,
  HABIT_ACTION_TYPE,
  habitsToLogFromAction,
} from './notifications.js';

const at = (y, m, d, h = 12) => new Date(y, m - 1, d, h, 0, 0);
const entry = (id, amount, when) => ({ id, amount, at: when.toISOString(), goalId: null });

describe('cleanNotificationSettings', () => {
  it('varsayılan olarak ikisi de kapalıdır', () => {
    expect(defaultNotificationSettings()).toEqual({ transfers: false, weekly: false, streak: false, habits: false, habitHour: 19 });
    expect(cleanNotificationSettings(undefined)).toEqual({ transfers: false, weekly: false, streak: false, habits: false, habitHour: 19 });
  });

  it('yalnızca gerçek true değerini açar', () => {
    expect(cleanNotificationSettings({ transfers: true, weekly: 'evet' })).toEqual({
      transfers: true,
      weekly: false,
      streak: false,
      habits: false,
      habitHour: 19,
    });
  });

  it('bozuk girdide varsayılana düşer', () => {
    expect(cleanNotificationSettings('çöp')).toEqual({ transfers: false, weekly: false, streak: false, habits: false, habitHour: 19 });
  });
});

describe('nextWeekday', () => {
  it('haftanın ilerisindeki günü bulur', () => {
    // 2026-03-10 Salı; bir sonraki Pazar 15'i.
    const next = nextWeekday(at(2026, 3, 10), 0, 18);
    expect(next.getDate()).toBe(15);
    expect(next.getHours()).toBe(18);
  });

  it('bugün o günse ve saat geçmediyse bugünü verir', () => {
    const next = nextWeekday(at(2026, 3, 15, 9), 0, 18);
    expect(next.getDate()).toBe(15);
  });

  it('bugün o günse ama saat geçtiyse haftaya atar', () => {
    const next = nextWeekday(at(2026, 3, 15, 20), 0, 18);
    expect(next.getDate()).toBe(22);
  });

  it('bozuk tarihte null verir', () => {
    expect(nextWeekday('bir ara', 0, 18)).toBeNull();
  });
});

describe('thisWeekTotal', () => {
  it('son yedi günü toplar', () => {
    const entries = [
      entry('a', 500, at(2026, 3, 10)),
      entry('b', 300, at(2026, 3, 8)),
      entry('c', 999, at(2026, 2, 1)),
    ];
    expect(thisWeekTotal(entries, at(2026, 3, 10))).toBe(800);
  });

  it('kayıt yoksa sıfırdır', () => {
    expect(thisWeekTotal([], at(2026, 3, 10))).toBe(0);
  });
});

describe('planNotifications', () => {
  const old = at(2026, 3, 1);
  const now = at(2026, 3, 12);

  it('ayarlar kapalıyken hiçbir şey kurmaz', () => {
    const state = { entries: [entry('a', 2600, old)], transfers: [], currency: 'GBP' };
    expect(planNotifications(state, now)).toEqual([]);
  });

  it('bekleyen para bir haftayı geçtiyse aktarım hatırlatması kurar', () => {
    const state = {
      entries: [entry('a', 2600, old)],
      transfers: [],
      currency: 'GBP',
      notifications: { transfers: true },
    };
    const plan = planNotifications(state, now);
    expect(plan).toHaveLength(1);
    expect(plan[0].id).toBe(NOTIFICATION_IDS.transfer);
    expect(plan[0].body).toContain('£26.00');
    expect(plan[0].body).toContain('11 days');
  });

  it('para yeni yazıldıysa aktarım hatırlatması kurmaz', () => {
    const state = {
      entries: [entry('a', 2600, at(2026, 3, 11))],
      transfers: [],
      currency: 'GBP',
      notifications: { transfers: true },
    };
    expect(planNotifications(state, now)).toEqual([]);
  });

  it('her şey aktarıldıysa hatırlatma kurmaz', () => {
    const state = {
      entries: [entry('a', 2600, old)],
      transfers: [{ id: 't1', amount: 2600, at: at(2026, 3, 2).toISOString() }],
      currency: 'GBP',
      notifications: { transfers: true },
    };
    expect(planNotifications(state, now)).toEqual([]);
  });

  it('haftalık özet kuruluyken tutarı yazar', () => {
    const state = {
      entries: [entry('a', 1500, at(2026, 3, 10))],
      transfers: [],
      currency: 'GBP',
      notifications: { weekly: true },
    };
    const plan = planNotifications(state, now);
    expect(plan).toHaveLength(1);
    expect(plan[0].id).toBe(NOTIFICATION_IDS.weekly);
    expect(plan[0].body).toContain('£15.00');
  });

  it('boş haftada suçlayıcı değil, davetkâr konuşur', () => {
    const state = { entries: [], transfers: [], currency: 'GBP', notifications: { weekly: true } };
    expect(planNotifications(state, now)[0].body).toContain('start');
  });

  it('para birimini kullanır', () => {
    const state = {
      entries: [entry('a', 15000, at(2026, 3, 10))],
      transfers: [],
      currency: 'TRY',
      notifications: { weekly: true },
    };
    expect(planNotifications(state, now)[0].body).toContain('₺150,00');
  });

  it('iki ayar birden açıkken ikisini de kurar', () => {
    const state = {
      entries: [entry('a', 2600, old)],
      transfers: [],
      currency: 'GBP',
      notifications: { transfers: true, weekly: true },
    };
    expect(planNotifications(state, now).map((n) => n.id)).toEqual([
      NOTIFICATION_IDS.transfer,
      NOTIFICATION_IDS.weekly,
    ]);
  });

  it('her bildirimin geleceğe dönük bir zamanı vardır', () => {
    const state = {
      entries: [entry('a', 2600, old)],
      transfers: [],
      currency: 'GBP',
      notifications: { transfers: true, weekly: true },
    };
    for (const item of planNotifications(state, now)) {
      expect(item.at.getTime()).toBeGreaterThan(now.getTime());
    }
  });
});

describe('seri hatırlatması', () => {
  const run = (to) =>
    Array.from({ length: to }, (_, i) => entry(`s${i}`, 100, at(2026, 3, i + 1)));
  const plan = (entries, now) =>
    planNotifications({ notifications: { streak: true }, entries }, now).filter(
      (n) => n.id === NOTIFICATION_IDS.streak
    );

  it('bugün yazılmadıysa bu akşam sekizde', () => {
    const [n] = plan(run(5), at(2026, 3, 6, 9));
    expect(n.at).toEqual(at(2026, 3, 6, 20));
    expect(n.title).toBe('Keep your 5-day streak');
  });

  it('bugün yazıldıysa yarın akşama', () => {
    const [n] = plan(run(6), at(2026, 3, 6, 9));
    expect(n.at).toEqual(at(2026, 3, 7, 20));
  });

  it('saat geçti ve yazılmadıysa kurulmaz; seri yoksa da kurulmaz', () => {
    expect(plan(run(5), at(2026, 3, 6, 21))).toEqual([]);
    expect(plan([], at(2026, 3, 6, 9))).toEqual([]);
  });

  it('kapalıysa kurulmaz', () => {
    expect(
      planNotifications({ notifications: { streak: false }, entries: run(5) }, at(2026, 3, 6, 9))
    ).toEqual([]);
  });
});

describe('alışkanlık hatırlatması', () => {
  // 2026-03-09 Pazartesi
  const mon = (h = 9) => new Date(2026, 2, 9, h);
  const coffee = { id: 'h1', amount: 400, note: 'Coffee', emoji: '☕', schedule: 'weekdays' };
  const tea = { id: 'h2', amount: 300, note: 'Tea', schedule: 'daily' };
  const base = { notifications: { habits: true, habitHour: 19 }, currency: 'GBP' };
  const plan = (state, now) =>
    planNotifications({ ...base, ...state }, now).filter((n) => n.id >= NOTIFICATION_IDS.habitBase);

  it('vadesi olan günlere seçilen saatte kurulur', () => {
    const p = plan({ habits: [coffee] }, mon());
    // Pzt–Cum 5 gün; Cmt/Paz yok
    expect(p.map((n) => n.at.getDay())).toEqual([1, 2, 3, 4, 5]);
    expect(p[0].at).toEqual(new Date(2026, 2, 9, 19));
    expect(p[0].title).toBe('☕ Coffee · £4.00');
    expect(p[0].actionTypeId).toBe(HABIT_ACTION_TYPE);
    expect(p[0].extra).toEqual({ kind: 'habits', day: '2026-03-09', habitIds: ['h1'] });
  });

  it('bugün işaretlenen ya da atlanan alışkanlık için bugüne kurulmaz', () => {
    const done = [{ id: 'e', amount: 400, habitId: 'h1', at: mon(8).toISOString() }];
    expect(plan({ habits: [coffee], entries: done }, mon())[0].extra.day).toBe('2026-03-10');
    expect(plan({ habits: [coffee], habitSkips: { h1: '2026-03-09' } }, mon())[0].extra.day).toBe('2026-03-10');
  });

  it('saat geçtiyse bugün atlanır; birden fazlası tek bildirimde', () => {
    const p = plan({ habits: [coffee, tea] }, mon(20));
    expect(p[0].extra.day).toBe('2026-03-10');
    expect(p[0].title).toBe('2 habits today');
    expect(p[0].body).toMatch(/☕ Coffee, Tea/);
  });

  it('kapalıysa ya da alışkanlık yoksa kurulmaz', () => {
    expect(planNotifications({ habits: [coffee], notifications: { habits: false } }, mon())).toEqual([]);
    expect(plan({ habits: [] }, mon())).toEqual([]);
  });

  it('"Log it" yalnızca o gün girilmemiş olanları döner', () => {
    const state = {
      habits: [coffee, tea],
      entries: [{ id: 'e', amount: 400, habitId: 'h1', at: mon(8).toISOString() }],
    };
    const extra = { kind: 'habits', day: '2026-03-09', habitIds: ['h1', 'h2'] };
    expect(habitsToLogFromAction(state, extra).map((h) => h.id)).toEqual(['h2']);
    expect(habitsToLogFromAction(state, null)).toEqual([]);
  });

  it('ayar saati sınırlarda kalır', () => {
    expect(cleanNotificationSettings({ habitHour: 3 }).habitHour).toBe(19);
    expect(cleanNotificationSettings({ habitHour: 21 }).habitHour).toBe(21);
  });
});
