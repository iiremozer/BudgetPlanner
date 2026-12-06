import { describe, it, expect } from 'vitest';
import {
  PERIOD_IDS,
  isPeriod,
  periodOf,
  periodsNeeded,
  finishDate,
  ratePerWeek,
  weeksAtRate,
  planStatus,
} from './pace.js';

const day = (y, m, d, h = 12) => new Date(y, m - 1, d, h, 0, 0);
const entry = (id, amount, at, goalId) => ({ id, amount, at: at.toISOString(), goalId });

describe('dönemler', () => {
  it('üç dönem tanımlı', () => {
    expect(PERIOD_IDS).toEqual(['week', 'fortnight', 'month']);
    expect(isPeriod('week')).toBe(true);
    expect(isPeriod('decade')).toBe(false);
  });

  it('bilinmeyen dönem haftaya düşer', () => {
    expect(periodOf('decade').id).toBe('week');
  });
});

describe('periodsNeeded', () => {
  it('tam bölünende doğru sayıyı verir', () => {
    expect(periodsNeeded(100000, 5000)).toBe(20);
  });

  it('artan kısmı yukarı yuvarlar', () => {
    expect(periodsNeeded(100000, 3000)).toBe(34);
  });

  it('hedef zaten dolmuşsa sıfırdır', () => {
    expect(periodsNeeded(0, 5000)).toBe(0);
    expect(periodsNeeded(-500, 5000)).toBe(0);
  });

  it('katkı yoksa null verir', () => {
    expect(periodsNeeded(100000, 0)).toBeNull();
    expect(periodsNeeded(100000, -10)).toBeNull();
    expect(periodsNeeded(100000, NaN)).toBeNull();
  });
});

describe('finishDate', () => {
  it('haftalık tempoda bitiş tarihini verir', () => {
    const end = finishDate(100000, 5000, 'week', day(2026, 1, 1));
    expect(end.getFullYear()).toBe(2026);
    expect(end.getMonth()).toBe(4); // 20 hafta = 140 gün → Mayıs
    expect(end.getDate()).toBe(21);
  });

  it('aylık tempo haftalıktan uzun sürer', () => {
    const weekly = finishDate(100000, 5000, 'week', day(2026, 1, 1));
    const monthly = finishDate(100000, 5000, 'month', day(2026, 1, 1));
    expect(monthly.getTime()).toBeGreaterThan(weekly.getTime());
  });

  it('katkı yoksa null verir', () => {
    expect(finishDate(100000, 0, 'week', day(2026, 1, 1))).toBeNull();
  });

  it('bozuk başlangıç tarihinde null verir', () => {
    expect(finishDate(100000, 5000, 'week', 'bir ara')).toBeNull();
  });
});

describe('ratePerWeek', () => {
  it('kayıt yoksa sıfırdır', () => {
    expect(ratePerWeek([], 'g1', day(2026, 3, 1))).toBe(0);
  });

  it('iki haftada 100 birikmişse haftalık 50 olur', () => {
    const entries = [
      entry('a', 5000, day(2026, 1, 1), 'g1'),
      entry('b', 5000, day(2026, 1, 8), 'g1'),
    ];
    expect(Math.round(ratePerWeek(entries, 'g1', day(2026, 1, 15)))).toBe(5000);
  });

  it('ilk hafta içinde bölme şişmez', () => {
    const entries = [entry('a', 5000, day(2026, 1, 1), 'g1')];
    expect(ratePerWeek(entries, 'g1', day(2026, 1, 2))).toBe(5000);
  });

  it('başka hedefin kayıtlarını saymaz', () => {
    const entries = [entry('a', 5000, day(2026, 1, 1), 'g2')];
    expect(ratePerWeek(entries, 'g1', day(2026, 1, 8))).toBe(0);
  });
});

describe('weeksAtRate', () => {
  it('tempoya göre kalan haftayı verir', () => {
    expect(weeksAtRate(100000, 5000)).toBe(20);
  });

  it('tempo yoksa null verir', () => {
    expect(weeksAtRate(100000, 0)).toBeNull();
  });

  it('kalan yoksa sıfırdır', () => {
    expect(weeksAtRate(0, 5000)).toBe(0);
  });
});

describe('planStatus', () => {
  const since = '2026-10-01T00:00:00.000Z';
  const goal = { id: 'g1', createdAt: since, plan: { perPeriod: 5000, period: 'week', since } };
  const at = (day) => new Date(Date.UTC(2026, 9, day, 12)).toISOString();

  it('ilk dönem dolmadan bir şey demez', () => {
    expect(planStatus(goal, [], new Date(Date.UTC(2026, 9, 5)))).toBeNull();
  });

  it('iki hafta sonra geride', () => {
    const entries = [{ goalId: 'g1', amount: 6000, at: at(3) }];
    const status = planStatus(goal, entries, new Date(Date.UTC(2026, 9, 16)));
    expect(status).toEqual({ expected: 10000, actual: 6000, diff: -4000 });
  });

  it('plan başlamadan önceki kayıtları saymaz, başka hedefi saymaz', () => {
    const entries = [
      { goalId: 'g1', amount: 9000, at: '2026-09-20T12:00:00.000Z' },
      { goalId: 'g2', amount: 9000, at: at(3) },
      { goalId: 'g1', amount: 7000, at: at(4) },
    ];
    expect(planStatus(goal, entries, new Date(Date.UTC(2026, 9, 9))).diff).toBe(2000);
  });

  it('başlangıç yoksa kuruluş tarihine bakar, o da yoksa null', () => {
    const old = { ...goal, plan: { perPeriod: 5000, period: 'week' } };
    expect(planStatus(old, [], new Date(Date.UTC(2026, 9, 9))).expected).toBe(5000);
    expect(planStatus({ ...old, createdAt: new Date(0).toISOString() }, [])).toBeNull();
  });

  it('plan yoksa null', () => {
    expect(planStatus({ id: 'g1' }, [])).toBeNull();
  });
});
