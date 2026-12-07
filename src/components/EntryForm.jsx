import { useEffect, useState } from 'react';
import { parseAmount, formatMoney } from '../lib/money.js';
import { PRESETS, presetAmount } from '../lib/presets.js';
import { sortGoals, primaryGoal } from '../lib/goals.js';
import { colorOf, filledWith } from '../lib/colors.js';
import { dayKey } from '../lib/savings.js';
import { daysAgoOf, formatDayLabel } from '../lib/dates.js';

const REPEATS = [
  { id: null, label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekends', label: 'Weekends' },
];

export default function EntryForm({ currency, goals, entries, generalName, onAdd }) {
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [goalId, setGoalId] = useState(null);
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState('');
  const [touchedGoal, setTouchedGoal] = useState(false);
  // Ne zaman: bugün (varsayılan), dün ya da takvimden seçilen bir gün.
  const [when, setWhen] = useState('today');
  const [pickedDay, setPickedDay] = useState('');
  // Tekrar seçilirse kayıt girilir ve bir alışkanlık kuralı da açılır.
  const [repeat, setRepeat] = useState(null);

  const ordered = sortGoals(goals);
  const suggested = primaryGoal(goals, entries);

  // Kullanıcı elle seçmediyse öncelik sırasındaki hedefe yaz.
  useEffect(() => {
    if (!touchedGoal) setGoalId(suggested ? suggested.id : null);
  }, [suggested?.id, touchedGoal]);

  const parsed = parseAmount(amount);
  const ready = parsed !== null && parsed > 0;

  function choose(preset) {
    const next = picked === preset.id ? null : preset.id;
    setPicked(next);
    setError('');
    if (next) {
      setNote(preset.label);
      setAmount(formatMoney(presetAmount(preset, currency), currency, { showSymbol: false }));
    } else {
      setNote('');
      setAmount('');
    }
  }

  function submit() {
    if (parsed === null) {
      setError('Enter the amount as a number, like 5 or 4.50.');
      return;
    }
    if (parsed <= 0) {
      setError('The amount needs to be more than zero.');
      return;
    }
    let daysAgo = when === 'yesterday' ? 1 : 0;
    if (when === 'date') {
      daysAgo = daysAgoOf(pickedDay);
      if (daysAgo === null) {
        setError('Pick the day you saved it.');
        return;
      }
      if (daysAgo < 0) {
        setError("That day hasn't happened yet. Pick today or earlier.");
        return;
      }
    }
    const preset = PRESETS.find((p) => p.id === picked);
    onAdd({
      amount: parsed,
      note: note.trim(),
      emoji: preset ? preset.emoji : null,
      goalId,
      daysAgo,
      repeat,
    });
    setNote('');
    setAmount('');
    setPicked(null);
    setError('');
    setWhen('today');
    setPickedDay('');
    setRepeat(null);
    // Seçilen hedef bir sonraki kayıtta da kalır: aynı hedefe art arda
    // yazan biri her seferinde yeniden seçmek zorunda kalmasın.
  }

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">What did you skip?</h2>
      </div>

      <div className="stack">
        <div className="tiles">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="tile"
              aria-pressed={picked === preset.id}
              onClick={() => choose(preset)}
            >
              <span className="tile-emoji" aria-hidden="true">
                {preset.emoji}
              </span>
              <span className="tile-label">{preset.label}</span>
            </button>
          ))}
        </div>

        <div>
          <label className="field-label" htmlFor="amount">
            Amount saved
          </label>
          <input
            id="amount"
            className="control control-amount"
            type="text"
            inputMode="decimal"
            placeholder={formatMoney(0, currency)}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (error) setError('');
            }}
          />
        </div>

        <div>
          <span className="field-label">Goes to</span>
          <div className="chips">
            {ordered.map((goal) => (
              <button
                key={goal.id}
                type="button"
                className="chip"
                aria-pressed={goalId === goal.id}
                onClick={() => {
                  setGoalId(goal.id);
                  setTouchedGoal(true);
                }}
                style={{
                  '--tone': filledWith(colorOf(goal.color).base).bg,
                  '--on-tone': filledWith(colorOf(goal.color).base).fg,
                }}
              >
                {goal.emoji} {goal.name}
              </button>
            ))}
            <button
              type="button"
              className="chip"
              aria-pressed={goalId === null}
              onClick={() => {
                setGoalId(null);
                setTouchedGoal(true);
              }}
            >
              💰 {generalName}
            </button>
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="note">
            Note (optional)
          </label>
          <input
            id="note"
            className="control"
            type="text"
            placeholder="e.g. Made coffee at home"
            value={note}
            maxLength={80}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <div>
          <span className="field-label">When</span>
          <div className="segmented segmented-3" role="group" aria-label="When">
            {[
              ['today', 'Today'],
              ['yesterday', 'Yesterday'],
              ['date', 'Pick a date'],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="segment"
                aria-pressed={when === id}
                onClick={() => {
                  setWhen(id);
                  if (error) setError('');
                  // Takvim açılınca iki gün önceden başlasın: dün zaten ayrı düğme.
                  if (id === 'date' && !pickedDay) {
                    const d = new Date();
                    d.setDate(d.getDate() - 2);
                    setPickedDay(dayKey(d));
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {when === 'date' ? (
            <>
              <input
                className="control control-date"
                type="date"
                aria-label="Day you saved it"
                value={pickedDay}
                max={dayKey(new Date())}
                onChange={(e) => {
                  setPickedDay(e.target.value);
                  if (error) setError('');
                }}
              />
              {daysAgoOf(pickedDay) >= 0 ? (
                <p className="preview">Logged for {formatDayLabel(pickedDay)}</p>
              ) : null}
            </>
          ) : null}
        </div>

        <div>
          <span className="field-label">Repeat</span>
          <div className="segmented segmented-4" role="group" aria-label="Repeat">
            {REPEATS.map((r) => (
              <button
                key={r.label}
                type="button"
                className="segment"
                aria-pressed={repeat === r.id}
                onClick={() => setRepeat(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>
          {repeat ? (
            <p className="preview">It will show up under Your habits for a one-tap tick.</p>
          ) : null}
        </div>

        {error ? <p className="error">{error}</p> : null}

        <button type="button" className="btn" onClick={submit} disabled={!ready}>
          {ready ? `Save ${formatMoney(parsed, currency)}` : 'Save'}
        </button>
      </div>
    </section>
  );
}
