import { useState } from 'react';
import { formatMoney } from '../lib/money.js';
import { activityFeed } from '../lib/feed.js';
import { togetherStreak } from '../lib/streaks.js';
import { formatDayLabel, formatTime } from '../lib/dates.js';
import { dayKey } from '../lib/savings.js';

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Dar sütun için kısa zaman: "19:00", "Yesterday", "Thu", "Nov 30". */
function when(at, now = new Date()) {
  const label = formatDayLabel(dayKey(at), now);
  if (label === 'Today') return formatTime(at);
  if (label === 'Yesterday') return label;
  const d = new Date(at);
  const days = Math.floor((now - d) / 86400000);
  return days < 7 ? SHORT_DAYS[d.getDay()] : `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

const FIRST = 5;

/** Paylaşılan hedeflerde kimin ne yaptığı, tek bir akışta. */
export default function TogetherCard({ state, currency }) {
  const [open, setOpen] = useState(false);
  const all = activityFeed(state, { limit: 20 });
  if (all.length === 0) return null;
  // Görülmemişler her zaman görünür; geri kalanı ilk beşe kadar.
  const fresh = all.filter((i) => i.unseen).length;
  const feed = open ? all : all.slice(0, Math.max(FIRST, fresh));

  const shared = state.goals.filter((g) => g.share?.code).map((g) => g.id);
  const together = togetherStreak(state.entries, shared, state.member?.name);
  const unseen = fresh;

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">Together</h2>
        <span className="card-note">
          {together > 0
            ? `🤝 ${together}-day streak together`
            : unseen > 0
              ? `${unseen} new since you last looked`
              : 'Both log on the same day to start a streak'}
        </span>
      </div>

      <ul className="feed">
        {feed.map((item) => (
          <li key={item.id} className={`feed-item${item.unseen ? ' feed-item-new' : ''}`}>
            <span className="feed-emoji" aria-hidden="true">
              {item.kind === 'reached' ? '🎉' : item.emoji ?? item.goal.emoji}
            </span>
            <span className="feed-body">
              {item.kind === 'reached' ? (
                <span className="feed-text">
                  <strong>{item.mine ? 'You' : item.name}</strong> filled {item.goal.emoji}{' '}
                  {item.goal.name}!
                </span>
              ) : (
                <span className="feed-text">
                  <strong>{item.mine ? 'You' : item.name}</strong> added{' '}
                  <strong>{formatMoney(item.amount, currency)}</strong> to {item.goal.name}
                  {item.note ? <span className="feed-note"> · {item.note}</span> : null}
                </span>
              )}
              <span className="feed-when">{when(item.at)}</span>
            </span>
          </li>
        ))}
      </ul>

      {all.length > feed.length ? (
        <button type="button" className="link" onClick={() => setOpen(true)}>
          Show more
        </button>
      ) : null}
    </section>
  );
}
