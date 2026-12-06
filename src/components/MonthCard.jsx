import { useState } from 'react';
import { formatMoney } from '../lib/money.js';
import { monthKey, shiftMonth, monthLabel, monthSummary, monthRange } from '../lib/monthly.js';
import { formatDayLabel } from '../lib/dates.js';

function changeText(s, currency) {
  if (s.change === null) return s.total > 0 ? 'First month with wins' : null;
  const pct = Math.round(Math.abs(s.change) * 100);
  if (pct === 0) return 'Same as the month before';
  const diff = formatMoney(Math.abs(s.total - s.prevTotal), currency);
  return s.change > 0 ? `↑ ${diff} more than the month before` : `↓ ${diff} less than the month before`;
}

/** Bir ayın özeti; geçmiş sekmesindeki kartta da açılıştaki özet kartında da kullanılır. */
export function MonthSummaryBody({ summary: s, currency }) {
  const change = changeText(s, currency);
  return (
    <>
      <p className="month-total">{formatMoney(s.total, currency)}</p>
      {change ? (
        <p className={`month-change${s.change > 0 ? ' month-change-up' : ''}`}>{change}</p>
      ) : null}

      {s.count === 0 ? (
        <p className="hint">Nothing logged this month.</p>
      ) : (
        <>
          <div className="month-days" aria-label={`${s.activeDays} of ${s.daysInMonth} days`}>
            <span
              className="month-days-fill"
              style={{ width: `${(s.activeDays / s.daysInMonth) * 100}%` }}
            />
          </div>
          <p className="month-days-text">
            Logged on {s.activeDays} of {s.daysInMonth} days · {s.count}{' '}
            {s.count === 1 ? 'win' : 'wins'}
          </p>

          <dl className="stats" style={{ marginTop: 12 }}>
            {s.top ? (
              <div className="stat">
                <dt>Top win</dt>
                <dd>
                  {s.top.emoji ? `${s.top.emoji} ` : ''}
                  {formatMoney(s.top.total, currency)}
                </dd>
                <dd className="stat-soft">
                  {s.top.label || 'Untitled'} ×{s.top.count}
                </dd>
              </div>
            ) : null}
            {s.bestDay ? (
              <div className="stat">
                <dt>Best day</dt>
                <dd>{formatMoney(s.bestDay.total, currency)}</dd>
                <dd className="stat-soft">{formatDayLabel(s.bestDay.day)}</dd>
              </div>
            ) : null}
          </dl>

          {s.goals.length > 1 ? (
            <ul className="month-split">
              {s.goals.map((g) => (
                <li key={g.name}>
                  <span>{g.name}</span>
                  <span className="month-split-total">{formatMoney(g.total, currency)}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {s.people.length > 1 ? (
            <ul className="month-split">
              {s.people.map((p) => (
                <li key={p.name}>
                  <span>{p.name}</span>
                  <span className="month-split-total">{formatMoney(p.total, currency)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}
    </>
  );
}

export default function MonthCard({ entries, currency, goals, generalName }) {
  const now = new Date();
  const current = monthKey(now);
  const [key, setKey] = useState(current);
  const months = monthRange(entries, now);
  const oldest = months[months.length - 1];
  const summary = monthSummary(entries, key, { goals, generalName });

  return (
    <section className="card">
      <div className="card-head month-head">
        <button
          type="button"
          className="month-nav"
          aria-label="Previous month"
          disabled={key <= oldest}
          onClick={() => setKey(shiftMonth(key, -1))}
        >
          ‹
        </button>
        <h2 className="card-title">{key === current ? 'This month' : monthLabel(key, now)}</h2>
        <button
          type="button"
          className="month-nav"
          aria-label="Next month"
          disabled={key >= current}
          onClick={() => setKey(shiftMonth(key, 1))}
        >
          ›
        </button>
      </div>
      <MonthSummaryBody summary={summary} currency={currency} />
    </section>
  );
}
