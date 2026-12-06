import { describe, it, expect } from 'vitest';
import {
  streakState,
  nextStreakMilestone,
  milestoneReached,
  freezeEarned,
  togetherStreak,
} from './streaks.js';

// Yerel saatle gün: ayın d'si, öğlen.
const day = (d, h = 12) => new Date(2026, 10, d, h).toISOString();
const on = (...days) => days.map((d, i) => ({ id: `e${i}`, amount: 100, at: day(d) }));
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const now = (d, h = 12) => new Date(2026, 10, d, h);

describe('streakState', () => {
  it('kayıt yoksa her şey sıfır', () => {
    expect(streakState([], now(10))).toMatchObject({ current: 0, best: 0, freezes: 0 });
  });

  it('bugün yazılmadıysa dünkü seri sürer', () => {
    const s = streakState(on(7, 8, 9), now(10, 9));
    expect(s.current).toBe(3);
    expect(s.loggedToday).toBe(false);
    expect(s.atRisk).toBe(false);
  });

  it('akşam olup bugün yazılmadıysa tehlikede', () => {
    expect(streakState(on(8, 9), now(10, 19)).atRisk).toBe(true);
  });

  it('dondurma hakkı yoksa kaçırılan gün seriyi kırar', () => {
    expect(streakState(on(5, 6, 8, 9), now(9)).current).toBe(2);
  });

  it('yedi günde bir dondurma kazanılır ve kaçırılan günü kapatır', () => {
    const s = streakState(on(...range(1, 7), 9, 10), now(10));
    expect(s.current).toBe(9);
    expect(s.frozen).toEqual(['2026-11-08']);
    expect(s.freezes).toBe(0);
  });

  it('en çok iki dondurma birikir', () => {
    expect(streakState(on(...range(1, 21)), now(21)).freezes).toBe(2);
  });

  it('seri kırılınca birikmiş dondurmalar gider', () => {
    const s = streakState(on(...range(1, 7), 11), now(11));
    expect(s.current).toBe(1);
    expect(s.freezes).toBe(0);
    expect(s.best).toBe(7);
  });

  it('en iyi seri dondurmalı köprüyü de sayar', () => {
    expect(streakState(on(...range(1, 7), ...range(9, 12)), now(20)).best).toBe(11);
  });

  it('gelecek tarihli kayıt döngüyü kilitlemez', () => {
    expect(streakState(on(25), now(10)).current).toBe(0);
  });
});

describe('eşikler', () => {
  it('sıradaki eşik ve kalan gün', () => {
    expect(nextStreakMilestone(5)).toMatchObject({ target: 7, left: 2 });
    expect(nextStreakMilestone(0)).toMatchObject({ target: 3, left: 3, ratio: 0 });
    expect(nextStreakMilestone(400)).toBeNull();
  });

  it('kayıtla geçilen eşik', () => {
    expect(milestoneReached(6, 7)).toBe(7);
    expect(milestoneReached(7, 8)).toBeNull();
    expect(milestoneReached(7, 7)).toBeNull();
  });

  it('dondurma kazanma anı', () => {
    expect(freezeEarned(13, 14)).toBe(true);
    expect(freezeEarned(14, 14)).toBe(false);
  });
});

describe('togetherStreak', () => {
  const e = (d, by, goalId = 'g1') => ({ id: `${d}${by}`, amount: 100, at: day(d), by, goalId });

  it('ikisinin de yazdığı ardışık günler', () => {
    const entries = [e(8, 'Ada'), e(8, 'Can'), e(9, 'Ada'), e(9, 'Can'), e(10, 'Ada')];
    expect(togetherStreak(entries, ['g1'], 'Ada', now(10))).toBe(2);
    expect(togetherStreak([...entries, e(10, 'Can')], ['g1'], 'Ada', now(10))).toBe(3);
  });

  it('paylaşılmayan hedef ve isimsiz kullanıcı sayılmaz', () => {
    const entries = [e(9, 'Ada', 'g2'), e(9, 'Can', 'g2')];
    expect(togetherStreak(entries, ['g1'], 'Ada', now(9))).toBe(0);
    expect(togetherStreak(entries, ['g2'], '', now(9))).toBe(0);
  });
});
