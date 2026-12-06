import { describe, it, expect } from 'vitest';
import { monthKey, shiftMonth, monthLabel, monthSummary, monthRange, recapDue } from './monthly.js';

const at = (m, d) => new Date(2026, m - 1, d, 12).toISOString();
const entries = [
  { id: '1', amount: 400, at: at(10, 3), note: 'Coffee', emoji: '☕', by: 'Ada' },
  { id: '2', amount: 1000, at: at(11, 2), note: 'Coffee', emoji: '☕', by: 'Ada' },
  { id: '3', amount: 400, at: at(11, 2), note: 'Coffee', emoji: '☕', by: 'Can', goalId: 'g1' },
  { id: '4', amount: 1200, at: at(11, 20), note: 'Takeaway', emoji: '🍔', by: 'Can' },
];

describe('ay anahtarları', () => {
  it('kaydırma yıl sınırını geçer', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12');
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(monthKey(new Date(2026, 2, 5))).toBe('2026-03');
  });

  it('bu yılın ayı yalnız adıyla', () => {
    expect(monthLabel('2026-11', new Date(2026, 11, 1))).toBe('November');
    expect(monthLabel('2025-11', new Date(2026, 11, 1))).toBe('November 2025');
  });
});

describe('monthSummary', () => {
  const s = monthSummary(entries, '2026-11', {
    goals: [{ id: 'g1', name: 'Japan', emoji: '🗾' }],
    generalName: 'Pot',
  });

  it('toplam, gün, önceki aya göre değişim', () => {
    expect(s.total).toBe(2600);
    expect(s.count).toBe(3);
    expect(s.activeDays).toBe(2);
    expect(s.daysInMonth).toBe(30);
    expect(s.prevTotal).toBe(400);
    expect(s.change).toBeCloseTo(5.5);
  });

  it('en iyi gün ve en çok kazandıran şey', () => {
    expect(s.bestDay).toEqual({ day: '2026-11-02', total: 1400 });
    expect(s.top).toMatchObject({ label: 'Coffee', total: 1400, count: 2 });
  });

  it('hedef ve kişi dağılımı', () => {
    expect(s.goals).toEqual([
      { name: '💰 Pot', total: 2200 },
      { name: '🗾 Japan', total: 400 },
    ]);
    expect(s.people).toEqual([
      { name: 'Can', total: 1600 },
      { name: 'Ada', total: 1000 },
    ]);
  });

  it('önceki ay boşsa değişim yok', () => {
    expect(monthSummary(entries, '2026-10').change).toBeNull();
  });
});

it('ay aralığı en eski kayıttan bugüne', () => {
  expect(monthRange(entries, new Date(2026, 11, 6))).toEqual(['2026-12', '2026-11', '2026-10']);
});

describe('recapDue', () => {
  it('ayın ilk haftası, geçen ay kayıt varsa ve görülmediyse', () => {
    expect(recapDue(entries, null, new Date(2026, 11, 3))).toBe('2026-11');
    expect(recapDue(entries, '2026-11', new Date(2026, 11, 3))).toBeNull();
    expect(recapDue(entries, null, new Date(2026, 11, 9))).toBeNull();
    expect(recapDue(entries, null, new Date(2027, 0, 2))).toBeNull();
  });
});
