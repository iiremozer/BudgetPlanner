import { formatMoney } from '../lib/money.js';
import { habitsToday, SCHEDULES } from '../lib/habits.js';

function goalName(goalId, goals, generalName) {
  const goal = goals.find((g) => g.id === goalId);
  return goal ? `${goal.emoji} ${goal.name}` : `💰 ${generalName}`;
}

export default function HabitsCard({
  habits,
  entries,
  skips,
  goals,
  generalName,
  currency,
  onLog,
  onSkip,
  onRemove,
}) {
  if (!habits.length) return null;
  const list = habitsToday(habits, entries, skips);
  const due = list.filter((x) => x.status === 'due').length;

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">Your habits</h2>
        <span className="card-note">{due > 0 ? `${due} to tick off today` : 'All done for today'}</span>
      </div>

      <ul className="habits">
        {list.map(({ habit, status, run }) => (
          <li key={habit.id} className={`habit habit-${status}`}>
            <span className="habit-emoji" aria-hidden="true">
              {habit.emoji ?? '✨'}
            </span>
            <span className="habit-body">
              <span className="habit-name">
                {habit.note || 'Win'} · {formatMoney(habit.amount, currency)}
              </span>
              <span className="habit-sub">
                {SCHEDULES[habit.schedule].label} · {goalName(habit.goalId, goals, generalName)}
                {run > 1 ? <span className="habit-run"> · 🔥 {run} in a row</span> : null}
              </span>
            </span>

            {status === 'due' ? (
              <span className="habit-actions">
                <button
                  type="button"
                  className="habit-skip"
                  aria-label={`Not today: ${habit.note || 'habit'}`}
                  onClick={() => onSkip(habit.id)}
                >
                  Not today
                </button>
                <button
                  type="button"
                  className="habit-tick"
                  aria-label={`Log ${habit.note || 'habit'}`}
                  onClick={() => onLog(habit)}
                >
                  ✓
                </button>
              </span>
            ) : (
              <span className="habit-actions">
                <span className="habit-state">
                  {status === 'done' ? 'Done ✓' : status === 'skipped' ? 'Skipped' : 'Rest day'}
                </span>
                <button
                  type="button"
                  className="row-remove"
                  aria-label={`Stop habit: ${habit.note || 'habit'}`}
                  onClick={() => {
                    if (window.confirm('Stop this habit? Wins you already logged stay.')) onRemove(habit.id);
                  }}
                >
                  ×
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
