import { describe, it, expect } from 'vitest';
import { mergeState, markDeleted, shareable, emptyDeleted, shareableGoal, mergeGoalBook } from './sync.js';

const entry = (id, at, by = 'A') => ({ id, amount: 500, at, by, goalId: null, note: '' });
const goal = (id, name, createdAt, updatedAt = createdAt) => ({
  id,
  name,
  target: 10000,
  emoji: '🎯',
  createdAt,
  updatedAt,
});

const base = (over = {}) => ({
  currency: 'GBP',
  currencyAt: '2026-01-01T00:00:00.000Z',
  goals: [],
  entries: [],
  deleted: emptyDeleted(),
  ...over,
});

describe('mergeState', () => {
  it('iki cihazın kayıtlarını birleştirir', () => {
    const local = base({ entries: [entry('a', '2026-01-01T10:00:00Z')] });
    const remote = base({ entries: [entry('b', '2026-01-02T10:00:00Z', 'B')] });
    const merged = mergeState(local, remote);
    expect(merged.entries.map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('aynı kaydı iki kez saymaz', () => {
    const shared = entry('a', '2026-01-01T10:00:00Z');
    const merged = mergeState(base({ entries: [shared] }), base({ entries: [shared] }));
    expect(merged.entries).toHaveLength(1);
  });

  it('kayıtları tarihe göre sıralar', () => {
    const local = base({ entries: [entry('c', '2026-01-03T10:00:00Z')] });
    const remote = base({
      entries: [entry('a', '2026-01-01T10:00:00Z'), entry('b', '2026-01-02T10:00:00Z')],
    });
    expect(mergeState(local, remote).entries.map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });

  it('sıradan bağımsızdır', () => {
    const local = base({ entries: [entry('a', '2026-01-01T10:00:00Z')] });
    const remote = base({ entries: [entry('b', '2026-01-02T10:00:00Z')] });
    const one = mergeState(local, remote).entries.map((e) => e.id);
    const two = mergeState(remote, local).entries.map((e) => e.id);
    expect(one).toEqual(two);
  });

  it('silinen kaydı geri diriltmez', () => {
    const gone = entry('a', '2026-01-01T10:00:00Z');
    const local = base({ entries: [], deleted: { entries: ['a'], goals: [] } });
    const remote = base({ entries: [gone] });
    expect(mergeState(local, remote).entries).toHaveLength(0);
  });

  it('karşı taraf sildiyse bizde de silinir', () => {
    const gone = entry('a', '2026-01-01T10:00:00Z');
    const local = base({ entries: [gone] });
    const remote = base({ entries: [], deleted: { entries: ['a'], goals: [] } });
    const merged = mergeState(local, remote);
    expect(merged.entries).toHaveLength(0);
    expect(merged.deleted.entries).toEqual(['a']);
  });

  it('hedeflerde daha yeni sürüm kazanır', () => {
    const local = base({ goals: [goal('g1', 'Eski ad', '2026-01-01T00:00:00Z')] });
    const remote = base({
      goals: [goal('g1', 'Yeni ad', '2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z')],
    });
    expect(mergeState(local, remote).goals[0].name).toBe('Yeni ad');
  });

  it('yerel değişiklik daha yeniyse korunur', () => {
    const local = base({
      goals: [goal('g1', 'Yerel', '2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z')],
    });
    const remote = base({
      goals: [goal('g1', 'Uzak', '2026-01-01T00:00:00Z', '2026-02-01T00:00:00Z')],
    });
    expect(mergeState(local, remote).goals[0].name).toBe('Yerel');
  });

  it('para birimini en son değiştiren kazanır', () => {
    const local = base({ currency: 'GBP', currencyAt: '2026-01-01T00:00:00Z' });
    const remote = base({ currency: 'TRY', currencyAt: '2026-02-01T00:00:00Z' });
    expect(mergeState(local, remote).currency).toBe('TRY');
  });

  it('uzak defter yoksa yereli döndürür', () => {
    const local = base({ entries: [entry('a', '2026-01-01T10:00:00Z')] });
    expect(mergeState(local, null)).toBe(local);
    expect(mergeState(local, 'çöp')).toBe(local);
  });

  it('yerel defter boşsa uzağı alır', () => {
    const remote = base({ entries: [entry('a', '2026-01-01T10:00:00Z')] });
    expect(mergeState(null, remote)).toBe(remote);
  });

  it('cihaza özel alanları bozmaz', () => {
    const local = { ...base(), member: { id: 'm1', name: 'Ada' } };
    const merged = mergeState(local, base());
    expect(merged.member).toEqual({ id: 'm1', name: 'Ada' });
  });
});

describe('markDeleted', () => {
  it('kimliği listeye ekler', () => {
    expect(markDeleted(emptyDeleted(), 'entries', 'a').entries).toEqual(['a']);
  });

  it('aynı kimliği iki kez eklemez', () => {
    const once = markDeleted(emptyDeleted(), 'goals', 'g1');
    expect(markDeleted(once, 'goals', 'g1').goals).toEqual(['g1']);
  });

  it('girdi nesnesini değiştirmez', () => {
    const original = emptyDeleted();
    markDeleted(original, 'entries', 'a');
    expect(original.entries).toEqual([]);
  });
});

describe('shareable', () => {
  it('cihaza özel alanları dışarıda bırakır', () => {
    const state = { ...base(), member: { id: 'm1', name: 'Ada' }, book: { code: 'ABC' } };
    const out = shareable(state);
    expect(out.member).toBeUndefined();
    expect(out.book).toBeUndefined();
    expect(out.currency).toBe('GBP');
  });
});

describe('hedef bazında paylaşım', () => {
  const shared = (over = {}) => ({
    goal: { id: 'g1', name: 'Ev', target: 100000, createdAt: '2026-01-01T00:00:00Z' },
    entries: [],
    deleted: emptyDeleted(),
    ...over,
  });

  const state = (over = {}) =>
    base({
      goals: [{ id: 'g1', name: 'Ev', target: 100000, createdAt: '2026-01-01T00:00:00Z', order: 0, share: { code: 'ABCD1234' } }],
      ...over,
    });

  it('paket yalnızca o hedefin kayıtlarını taşır', () => {
    const s = state({
      entries: [
        { ...entry('a', '2026-01-02T10:00:00Z'), goalId: 'g1' },
        { ...entry('b', '2026-01-02T11:00:00Z'), goalId: 'g2' },
        entry('c', '2026-01-02T12:00:00Z'),
      ],
    });
    const pkg = shareableGoal(s, 'g1');
    expect(pkg.entries.map((e) => e.id)).toEqual(['a']);
  });

  it('paylaşım kodu sunucuya gitmez', () => {
    expect(shareableGoal(state(), 'g1').goal.share).toBeUndefined();
  });

  it('bilinmeyen hedefte null verir', () => {
    expect(shareableGoal(state(), 'yok')).toBeNull();
  });

  it('karşı tarafın kayıtlarını ekler', () => {
    const local = state({ entries: [{ ...entry('a', '2026-01-02T10:00:00Z'), goalId: 'g1' }] });
    const remote = shared({ entries: [{ ...entry('b', '2026-01-03T10:00:00Z', 'B'), goalId: 'g1' }] });
    const merged = mergeGoalBook(local, remote, 'g1');
    expect(merged.entries.map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('başka hedefin ve genel kasanın kayıtlarına dokunmaz', () => {
    const local = state({
      entries: [
        { ...entry('gizli', '2026-01-02T09:00:00Z'), goalId: 'g2' },
        entry('kasa', '2026-01-02T08:00:00Z'),
      ],
    });
    const merged = mergeGoalBook(local, shared(), 'g1');
    expect(merged.entries.map((e) => e.id).sort()).toEqual(['gizli', 'kasa']);
  });

  it('yerel paylaşım kodunu korur', () => {
    const merged = mergeGoalBook(state(), shared(), 'g1');
    expect(merged.goals[0].share).toEqual({ code: 'ABCD1234' });
  });

  it('yerel sıra numarasını korur', () => {
    const local = state();
    local.goals[0].order = 3;
    const merged = mergeGoalBook(local, shared({ goal: { ...shared().goal, order: 0 } }), 'g1');
    expect(merged.goals[0].order).toBe(3);
  });

  it('hedef yerelde yoksa oluşturur', () => {
    const local = base();
    const merged = mergeGoalBook(local, shared({ entries: [{ ...entry('a', '2026-01-02T10:00:00Z'), goalId: 'g1' }] }), 'g1');
    expect(merged.goals.map((g) => g.id)).toEqual(['g1']);
    expect(merged.entries).toHaveLength(1);
  });

  it('silinen kaydı geri getirmez', () => {
    const local = state({ entries: [], deleted: { entries: ['a'], goals: [] } });
    const remote = shared({ entries: [{ ...entry('a', '2026-01-02T10:00:00Z'), goalId: 'g1' }] });
    expect(mergeGoalBook(local, remote, 'g1').entries).toHaveLength(0);
  });

  it('uzak paket bozuksa yereli döndürür', () => {
    const local = state();
    expect(mergeGoalBook(local, null, 'g1')).toBe(local);
    expect(mergeGoalBook(local, { entries: [] }, 'g1')).toBe(local);
  });
});

describe('banka bağlantısı paylaşılmaz', () => {
  it('paketin içinde yer almaz', () => {
    const state = {
      ...base(),
      goals: [{ id: 'g1', name: 'Ev', target: 100000, createdAt: '2026-01-01T00:00:00Z' }],
      bankLink: { url: 'https://bank.example.com/' },
      transfers: [{ id: 't1', amount: 500, at: '2026-01-02T00:00:00Z' }],
    };
    const pkg = shareableGoal(state, 'g1');
    expect(pkg.bankLink).toBeUndefined();
    expect(pkg.transfers).toBeUndefined();
  });

  it('birleştirmede yerel bağlantı korunur', () => {
    const local = {
      ...base(),
      goals: [{ id: 'g1', name: 'Ev', target: 100000, createdAt: '2026-01-01T00:00:00Z' }],
      bankLink: { url: 'https://bank.example.com/' },
    };
    const remote = {
      goal: { id: 'g1', name: 'Ev', target: 100000, createdAt: '2026-01-01T00:00:00Z' },
      entries: [],
      deleted: emptyDeleted(),
      bankLink: { url: 'https://sahte.example.com/' },
    };
    expect(mergeGoalBook(local, remote, 'g1').bankLink).toEqual({ url: 'https://bank.example.com/' });
  });
});

describe('paylaşılan hedeften taşınan kayıt', () => {
  it('eşitlemeden sonra iki kez sayılmaz', () => {
    const trip = { id: 'g1', name: 'Trip', target: 100000, createdAt: '2026-01-01T00:00:00Z' };
    const entry = { id: 'e1', amount: 5000, goalId: 'g1', at: '2026-10-01T10:00:00Z' };
    const before = { goals: [trip], entries: [entry], deleted: { entries: [], goals: [] } };
    const remote = shareableGoal(before, 'g1');

    // Uygulama taşırken yeni kimlik verip eskisini silinmiş sayıyor.
    const moved = {
      ...before,
      entries: [{ ...entry, id: 'e2', goalId: null }],
      deleted: markDeleted(before.deleted, 'entries', 'e1'),
    };
    const merged = mergeGoalBook(moved, remote, 'g1');
    expect(merged.entries.map((e) => `${e.id}:${e.goalId}`)).toEqual(['e2:null']);
  });
});
