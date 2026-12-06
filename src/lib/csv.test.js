import { describe, it, expect } from 'vitest';
import { toCsv, csvFilename } from './csv.js';

describe('toCsv', () => {
  const state = {
    currency: 'TRY',
    generalName: 'Everyday pot',
    goals: [{ id: 'g1', name: 'Tatil, yaz' }],
    entries: [
      { id: 'b', amount: 25050, goalId: 'g1', note: 'Dedi ki "yeter"', by: 'Ada', at: new Date(2026, 9, 2, 9, 5).toISOString() },
      { id: 'a', amount: 400, goalId: null, note: '=SUM(A1)', by: '', at: new Date(2026, 9, 1, 18, 30).toISOString() },
    ],
  };

  it('başlık ve eskiden yeniye satırlar', () => {
    const lines = toCsv(state).split('\r\n');
    expect(lines[0]).toBe('Date,Time,Amount,Currency,Goal,Note,By');
    expect(lines[1]).toBe("2026-10-01,18:30,4.00,TRY,Everyday pot,'=SUM(A1),");
    expect(lines[2]).toBe('2026-10-02,09:05,250.50,TRY,"Tatil, yaz","Dedi ki ""yeter""",Ada');
  });

  it('boş defterde yalnızca başlık', () => {
    expect(toCsv({ entries: [] })).toBe('Date,Time,Amount,Currency,Goal,Note,By');
  });

  it('dosya adı tarihli', () => {
    expect(csvFilename(new Date(2026, 0, 5))).toBe('savings-book-2026-01-05.csv');
  });
});
