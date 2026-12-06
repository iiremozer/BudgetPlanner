import { formatMoney } from '../lib/money.js';
import { streakState, nextStreakMilestone, FREEZE_EVERY, MAX_FREEZES } from '../lib/streaks.js';
import { last7Days, bestDay, activeDays, averageWin } from '../lib/stats.js';
import { formatDayLabel } from '../lib/dates.js';
import MonthCard from './MonthCard.jsx';

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function streakHint(s) {
  if (s.current === 0) return 'Log a win today to start a streak.';
  if (s.atRisk) {
    return s.freezes > 0
      ? `Nothing logged today. A freeze will cover it, but you only have ${s.freezes}.`
      : 'Nothing logged today. Log one win before midnight to keep it going.';
  }
  if (s.loggedToday) return 'Today counts. See you tomorrow.';
  return 'A day counts when you log at least one win.';
}

export default function StreakTab({ entries, currency, goals, generalName, children }) {
  const s = streakState(entries);
  const next = nextStreakMilestone(s.current);
  const week = last7Days(entries);
  const frozen = new Set(s.frozen);
  const top = bestDay(entries);
  // Bir sonraki dondurmaya kaç gün: hak dolu değilse.
  const towardFreeze = s.current % FREEZE_EVERY;

  return (
    <>
      <section className={`hero${s.atRisk ? ' hero-risk' : ''}`}>
        <p className="hero-label">Current streak</p>
        <p className="hero-amount">
          {s.current > 0 ? '🔥 ' : ''}
          {s.current}
          <span className="hero-unit">{s.current === 1 ? ' day' : ' days'}</span>
        </p>

        {next && s.current > 0 ? (
          <div className="milestone">
            <div className="milestone-bar">
              <span className="milestone-fill" style={{ width: `${next.ratio * 100}%` }} />
            </div>
            <p className="milestone-text">
              {next.left} {next.left === 1 ? 'day' : 'days'} to {next.target}
            </p>
          </div>
        ) : null}

        <div className="hero-meta">
          <span className="pill" aria-label={`${s.freezes} streak freezes`}>
            {s.freezes > 0 ? '❄️'.repeat(s.freezes) : '❄️ 0'}{' '}
            {s.freezes === 1 ? 'freeze' : 'freezes'}
          </span>
          <span className="pill">Best {s.best} {s.best === 1 ? 'day' : 'days'}</span>
          <span className="pill">{activeDays(entries)} active days</span>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">This week</h2>
          <span className="card-note">{week.filter((d) => d.hit).length} of 7</span>
        </div>

        <div className="week">
          {week.map((d) => {
            const ice = frozen.has(d.day);
            return (
              <div key={d.day} className="week-day">
                <div
                  className={`week-dot${d.hit ? ' week-dot-on' : ''}${ice ? ' week-dot-ice' : ''}`}
                  title={ice ? 'Covered by a freeze' : undefined}
                >
                  {d.hit ? '✓' : ice ? '❄' : ''}
                </div>
                <span className="week-letter">{LETTERS[d.weekday]}</span>
              </div>
            );
          })}
        </div>

        <p className="hint" style={{ marginTop: 14 }}>
          {streakHint(s)}
        </p>
        <p className="hint hint-small">
          {s.freezes >= MAX_FREEZES
            ? `Freezes full (${MAX_FREEZES}). A missed day uses one automatically.`
            : `Every ${FREEZE_EVERY} days in a row earns a freeze${
                s.current > 0 ? ` — ${FREEZE_EVERY - towardFreeze} to go` : ''
              }. A missed day uses one automatically.`}
        </p>
      </section>

      <MonthCard entries={entries} currency={currency} goals={goals} generalName={generalName} />

      {children}

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">All time</h2>
        </div>

        <dl className="stats">
          <div className="stat">
            <dt>Wins logged</dt>
            <dd>{entries.length}</dd>
          </div>
          <div className="stat">
            <dt>Average win</dt>
            <dd>{formatMoney(averageWin(entries), currency)}</dd>
          </div>
          <div className="stat">
            <dt>Best day</dt>
            <dd>{top ? formatMoney(top.total, currency) : '—'}</dd>
          </div>
          <div className="stat">
            <dt>That was</dt>
            <dd className="stat-soft">{top ? formatDayLabel(top.day) : '—'}</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
