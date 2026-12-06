// Paylaşılan hedeflerde olanların akışı: kim, ne zaman, neye, ne kadar.
// Tek tek hedef kartlarında "son eklenen" zaten var; akış hepsini bir
// arada, zaman sırasıyla gösterir. Hedefe ulaşma da bir olay sayılır.

const UNNAMED = 'Someone';

/**
 * @returns {{id, kind: 'win'|'reached', name, mine, amount?, note?, emoji?, goal, at, unseen}[]}
 */
export function activityFeed(state, { limit = 12 } = {}) {
  const shared = (state?.goals ?? []).filter((g) => g.share?.code);
  if (shared.length === 0) return [];
  const byId = new Map(shared.map((g) => [g.id, g]));
  const me = (state?.member?.name ?? '').trim();
  const seen = state?.seen ?? {};

  const items = [];
  const running = new Map();
  const ordered = (state?.entries ?? [])
    .filter((e) => byId.has(e?.goalId))
    .sort((a, b) => new Date(a.at) - new Date(b.at));

  for (const e of ordered) {
    const goal = byId.get(e.goalId);
    const name = (e.by ?? '').trim() || UNNAMED;
    const mine = !!me && name === me;
    const seenAt = seen[goal.id] ? new Date(seen[goal.id]).getTime() : 0;
    const unseen = !mine && new Date(e.at).getTime() > seenAt;
    items.push({
      id: e.id,
      kind: 'win',
      name,
      mine,
      amount: e.amount,
      note: e.note ?? '',
      emoji: e.emoji ?? null,
      goal,
      at: e.at,
      unseen,
    });

    // Hedefin eşiği bu kayıtla geçildiyse ayrı bir olay.
    const before = running.get(goal.id) ?? 0;
    const after = before + e.amount;
    running.set(goal.id, after);
    if (goal.target > 0 && before < goal.target && after >= goal.target) {
      items.push({ id: `${e.id}-reached`, kind: 'reached', name, mine, goal, at: e.at, unseen });
    }
  }

  return items.reverse().slice(0, limit);
}

/** Paylaşılan hedeflerden en az birinde başka biri de var mı. */
export function hasPartner(state) {
  const me = (state?.member?.name ?? '').trim();
  const shared = new Set((state?.goals ?? []).filter((g) => g.share?.code).map((g) => g.id));
  return (state?.entries ?? []).some(
    (e) => shared.has(e?.goalId) && ((e.by ?? '').trim() || UNNAMED) !== (me || UNNAMED)
  );
}
