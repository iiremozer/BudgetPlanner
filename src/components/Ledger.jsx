import { useEffect, useState } from 'react';
import { groupEntriesByDay } from '../lib/savings.js';
import { formatMoney, parseAmount } from '../lib/money.js';
import { formatDayLabel, formatTime } from '../lib/dates.js';
import { colorOf } from '../lib/colors.js';
import Icon from './Icon.jsx';

const PAGE = 6;
// Yıllardır kullanan birinin binlerce kaydı var; hepsini birden çizmek
// telefonda takılıyordu. Her dokunuşta bir parti daha açılıyor.
const MORE = 50;

export default function Ledger({
  entries,
  goals,
  currency,
  generalName,
  lastId,
  onRemove,
  onRestore,
  onUpdate,
}) {
  const [limit, setLimit] = useState(PAGE);
  // Çarpı tek dokunuşla siliyor; yanlışlıkla silineni geri almak için.
  const [removed, setRemoved] = useState(null);
  useEffect(() => {
    if (!removed) return undefined;
    const id = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(id);
  }, [removed]);
  // Düzenlenen kaydın kimliği ve taslak alanlar.
  const [editing, setEditing] = useState(null);
  const [draftAmount, setDraftAmount] = useState('');
  const [draftNote, setDraftNote] = useState('');
  const [editError, setEditError] = useState('');

  function startEdit(entry) {
    setEditing(entry.id);
    setDraftAmount(formatMoney(entry.amount, currency, { showSymbol: false }));
    setDraftNote(entry.note ?? '');
    setEditError('');
  }

  function saveEdit(entry) {
    const amount = parseAmount(draftAmount);
    if (amount === null || amount <= 0) {
      setEditError('Enter an amount more than zero, like 5 or 4.50.');
      return;
    }
    onUpdate(entry.id, { amount, note: draftNote.trim() });
    setEditing(null);
  }
  const goalById = new Map(goals.map((g) => [g.id, g]));

  const days = groupEntriesByDay(entries);
  let shown = 0;
  const visible = [];
  for (const group of days) {
    if (shown >= limit) break;
    const slice = group.entries.slice(0, limit - shown);
    shown += slice.length;
    visible.push({ ...group, entries: slice });
  }
  const left = entries.length - shown;

  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">Recent wins</h2>
        {entries.length > 0 ? <span className="card-note">{entries.length}</span> : null}
      </div>

      {removed ? (
        <div className="just-added">
          <span className="just-added-text">
            Deleted {removed.note || 'a win'} · {formatMoney(removed.amount, currency)}
          </span>
          <button
            type="button"
            className="link"
            onClick={() => {
              onRestore(removed);
              setRemoved(null);
            }}
          >
            Undo
          </button>
        </div>
      ) : null}

      {entries.length === 0 ? (
        <p className="empty">Nothing logged yet. Add the first win above.</p>
      ) : (
        <>
          {visible.map((group) => (
            <div key={group.day}>
              <p className="day-label">{formatDayLabel(group.day)}</p>
              {group.entries.map((entry) => {
                const goal = entry.goalId ? goalById.get(entry.goalId) : null;
                if (editing === entry.id) {
                  return (
                    <div key={entry.id} className="row-edit stack">
                      <div className="two-up">
                        <input
                          className="control control-amount"
                          type="text"
                          inputMode="decimal"
                          aria-label="Amount"
                          value={draftAmount}
                          onChange={(e) => {
                            setDraftAmount(e.target.value);
                            setEditError('');
                          }}
                        />
                        <input
                          className="control"
                          type="text"
                          aria-label="Note"
                          placeholder="Note"
                          maxLength={80}
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                        />
                      </div>
                      {editError ? <p className="error">{editError}</p> : null}
                      <div className="share-foot">
                        <button type="button" className="link" onClick={() => setEditing(null)}>
                          Cancel
                        </button>
                        <button type="button" className="btn btn-ghost" onClick={() => saveEdit(entry)}>
                          Save changes
                        </button>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={entry.id} className={`row${entry.id === lastId ? ' row-new' : ''}`}>
                    <span
                      className="row-emoji"
                      style={{ background: goal ? colorOf(goal.color).tint : '#f6f4f0' }}
                      aria-hidden="true"
                    >
                      {entry.emoji || '💰'}
                    </span>
                    <div className="row-body">
                      <div className="row-note">{entry.note || 'Saved'}</div>
                      <div className="row-sub">
                        {formatTime(entry.at)}
                        {entry.by ? ` · ${entry.by}` : ''}
                      </div>
                      {goals.length > 0 ? (
                        <select
                          className="row-goal-pick"
                          aria-label="Which goal this went to"
                          value={entry.goalId ?? ''}
                          onChange={(e) => onUpdate(entry.id, { goalId: e.target.value || null })}
                        >
                          <option value="">💰 {generalName}</option>
                          {goals.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.emoji} {g.name}
                            </option>
                          ))}
                        </select>
                      ) : null}
                    </div>
                    <span className="row-amount">+{formatMoney(entry.amount, currency)}</span>
                    <button
                      type="button"
                      className="row-remove"
                      aria-label="Edit entry"
                      onClick={() => startEdit(entry)}
                    >
                      <Icon name="pencil" size={15} />
                    </button>
                    <button
                      type="button"
                      className="row-remove"
                      aria-label="Delete entry"
                      onClick={() => {
                        onRemove(entry.id);
                        setRemoved(entry);
                      }}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          ))}

          {left > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 14 }}
              onClick={() => setLimit((n) => n + MORE)}
            >
              {left > MORE ? `Show ${MORE} more · ${left} left` : `Show all ${entries.length}`}
            </button>
          ) : limit > PAGE ? (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 14 }}
              onClick={() => setLimit(PAGE)}
            >
              Show less
            </button>
          ) : null}
        </>
      )}
    </section>
  );
}
