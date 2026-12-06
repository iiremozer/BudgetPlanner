import { describe, it, expect } from 'vitest';
import { activityFeed, hasPartner } from './feed.js';

const at = (d) => new Date(2026, 10, d, 12).toISOString();
const state = {
  member: { id: 'm', name: 'Ada' },
  seen: { g1: at(3) },
  goals: [
    { id: 'g1', name: 'Japan', target: 1000, share: { code: 'ABCDEFGH' } },
    { id: 'g2', name: 'Private', target: 1000 },
  ],
  entries: [
    { id: 'a', amount: 600, at: at(2), by: 'Ada', goalId: 'g1' },
    { id: 'b', amount: 300, at: at(4), by: 'Can', goalId: 'g1' },
    { id: 'c', amount: 200, at: at(5), by: 'Can', goalId: 'g1' },
    { id: 'd', amount: 900, at: at(6), by: 'Ada', goalId: 'g2' },
  ],
};

describe('activityFeed', () => {
  const feed = activityFeed(state);

  it('yalnızca paylaşılan hedefler, yeniden eskiye', () => {
    expect(feed.filter((i) => i.kind === 'win').map((i) => i.id)).toEqual(['c', 'b', 'a']);
  });

  it('hedefe ulaşma ayrı bir olay', () => {
    expect(feed[0]).toMatchObject({ kind: 'reached', name: 'Can' });
  });

  it('görülmemiş olanlar başkasından ve son bakıştan sonra', () => {
    const unseen = feed.filter((i) => i.unseen && i.kind === 'win').map((i) => i.id);
    expect(unseen).toEqual(['c', 'b']);
    expect(feed.find((i) => i.id === 'a').mine).toBe(true);
  });

  it('paylaşım yoksa boş', () => {
    expect(activityFeed({ ...state, goals: [state.goals[1]] })).toEqual([]);
  });
});

it('ortak var mı', () => {
  expect(hasPartner(state)).toBe(true);
  expect(hasPartner({ ...state, entries: state.entries.filter((e) => e.by === 'Ada') })).toBe(false);
});
