import { describe, it, expect } from 'vitest';
import { cleanHabit, cleanHabitSkips, isDueOn, habitRun, habitsToday, sameHabit } from './habits.js';

// Kasım 2026: 9 Pazartesi, 14 Cumartesi.
const date = (d, h = 12) => new Date(2026, 10, d, h);
const done = (id, ...days) => days.map((d) => ({ id: `${id}${d}`, habitId: id, amount: 400, at: date(d).toISOString() }));
const coffee = { id: 'h1', amount: 400, note: 'Coffee', emoji: '☕', goalId: null, schedule: 'weekdays' };

describe('cleanHabit', () => {
  it('bozuk kuralı düşürür, bilinmeyen hedefi kasaya çevirir', () => {
    expect(cleanHabit({ id: 'h', amount: 0, schedule: 'daily' })).toBeNull();
    expect(cleanHabit({ id: 'h', amount: 5, schedule: 'monthly' })).toBeNull();
    expect(cleanHabit({ id: 'h', amount: 5, schedule: 'daily', goalId: 'x' }, new Set()).goalId).toBeNull();
  });

  it('atlama işaretlerinde yalnızca gün anahtarı kalır', () => {
    expect(cleanHabitSkips({ a: '2026-11-09', b: 'dün', c: 5 })).toEqual({ a: '2026-11-09' });
  });
});

describe('takvim', () => {
  it('hafta içi kuralı cumartesi vadesiz', () => {
    expect(isDueOn(coffee, date(9))).toBe(true);
    expect(isDueOn(coffee, date(14))).toBe(false);
  });

  it('hafta sonu hafta içi serisini bozmaz', () => {
    expect(habitRun(coffee, done('h1', 12, 13, 16), date(16))).toBe(3);
  });

  it('vadeli bir gün kaçarsa seri biter', () => {
    expect(habitRun(coffee, done('h1', 10, 12, 13), date(13))).toBe(2);
  });

  it('bugün henüz yapılmadıysa dünden sayılır', () => {
    expect(habitRun(coffee, done('h1', 12, 13), date(16, 8))).toBe(2);
  });
});

describe('habitsToday', () => {
  const tea = { ...coffee, id: 'h2', note: 'Tea' };
  const weekend = { ...coffee, id: 'h3', schedule: 'weekends' };

  it('vadeli olanlar üstte, durumlar doğru', () => {
    const list = habitsToday([weekend, tea, coffee], done('h1', 9), { h2: '2026-11-09' }, date(9));
    expect(list.map((x) => [x.habit.id, x.status])).toEqual([
      ['h1', 'done'],
      ['h2', 'skipped'],
      ['h3', 'rest'],
    ]);
  });

  it('dünkü atlama bugünü etkilemez', () => {
    const [item] = habitsToday([tea], [], { h2: '2026-11-09' }, date(10));
    expect(item.status).toBe('due');
  });
});

it('aynı kural tekrar açılmaz', () => {
  expect(sameHabit(coffee, { ...coffee, id: 'x', note: 'coffee' })).toBe(true);
  expect(sameHabit(coffee, { ...coffee, schedule: 'daily' })).toBe(false);
});
