import { monthLabel, monthSummary } from '../lib/monthly.js';
import { MonthSummaryBody } from './MonthCard.jsx';

/** Ayın ilk haftasında bir kez: geçen ay nasıl geçti. */
export default function RecapCard({ month, entries, goals, generalName, currency, onDismiss }) {
  const summary = monthSummary(entries, month, { goals, generalName });
  return (
    <section className="card recap">
      <div className="card-head">
        <h2 className="card-title">Your {monthLabel(month)} 🗓️</h2>
        <button type="button" className="link" style={{ padding: 0 }} onClick={onDismiss}>
          Got it
        </button>
      </div>
      <MonthSummaryBody summary={summary} currency={currency} />
    </section>
  );
}
