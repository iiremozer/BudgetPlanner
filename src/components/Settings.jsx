import { useRef, useState } from 'react';
import { CURRENCIES, CURRENCY_CODES } from '../lib/money.js';
import { toBackup, fromBackup, backupFilename } from '../lib/backup.js';
import { toCsv, csvFilename } from '../lib/csv.js';
import { normalizeBankLink, hostOf } from '../lib/banklink.js';
import { ACCENTS, THEMES } from '../lib/colors.js';
import { isNative, requestNotificationPermission, shareBackupText, openExternal } from '../lib/native.js';

export const PRIVACY_URL = 'https://iiremozer.github.io/BudgetPlanner/privacy.html';

const THEME_LABELS = { system: 'Match phone', light: 'Light', dark: 'Dark' };

/** Bu sürümün derlendiği an. Hangi sürüme baktığını buradan anlıyorsun. */
function buildStamp() {
  try {
    if (typeof __BUILD_AT__ === 'undefined') return '';
    const at = new Date(__BUILD_AT__);
    if (Number.isNaN(at.getTime())) return '';
    return `Build ${at.toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  } catch {
    return '';
  }
}

export default function Settings({
  member,
  currency,
  state,
  onSetName,
  onCurrencyChange,
  onRestore,
  bankLink,
  onSetBankLink,
  onEraseEverything,
  theme,
  accent,
  onSetTheme,
  onSetAccent,
  notifications,
  onSetNotifications,
  onClose,
}) {
  const [name, setName] = useState(member?.name ?? '');
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(null);
  const [message, setMessage] = useState('');
  const [link, setLink] = useState(bankLink?.url ?? '');
  const [linkError, setLinkError] = useState('');
  const [confirmErase, setConfirmErase] = useState(false);
  // Silinirken sunucudaki kopyası da gidecek hedeflerin kimlikleri.
  const [alsoDelete, setAlsoDelete] = useState([]);
  const [permissionDenied, setPermissionDenied] = useState(false);
  // Native uygulamadan "Kopyala" ile alınan yedek buraya yapıştırılıyor.
  const [pasting, setPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const fileInput = useRef(null);
  const [bank, setBank] = useState(bankLink?.url ?? '');
  const [bankError, setBankError] = useState('');

  const sharedGoals = (state?.goals ?? []).filter((goal) => goal?.share?.code);

  async function exportBackup() {
    const payload = toBackup(state);
    if (isNative()) {
      if (await shareBackupText(JSON.stringify(payload))) {
        setMessage(
          `Shared ${payload.counts.entries} wins and ${payload.counts.goals} goals. To move them to the home-screen app, choose Copy and use "Paste a copy" there.`
        );
      }
      return;
    }
    download(JSON.stringify(payload, null, 2), 'application/json', backupFilename());
    setMessage(`Saved ${payload.counts.entries} wins and ${payload.counts.goals} goals.`);
  }

  async function exportCsv() {
    const text = toCsv(state);
    const count = state?.entries?.length ?? 0;
    if (isNative()) {
      if (await shareBackupText(text, 'Savings book spreadsheet')) {
        setMessage(`Shared ${count} wins as a spreadsheet.`);
      }
      return;
    }
    download(text, 'text/csv', csvFilename());
    setMessage(`Saved ${count} wins as a spreadsheet.`);
  }

  function download(text, type, filename) {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Tarayıcı bu adresi zaten bırakmışsa sorun değil.
      }
    }, 1000);
  }

  function readPasted() {
    const restored = fromBackup(pasted.trim());
    if (!restored) {
      setMessage('That text is not a savings book backup.');
      return;
    }
    setPending(restored);
    setPasting(false);
    setPasted('');
    setMessage('');
  }

  function readFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const restored = fromBackup(String(reader.result));
      if (!restored) {
        setMessage('That file is not a savings book backup.');
        setPending(null);
        return;
      }
      setPending(restored);
      setMessage('');
    };
    reader.onerror = () => setMessage('Could not read that file.');
    reader.readAsText(file);
  }

  return (
    <>
      <div className="sheet-head">
        <h2 className="sheet-title">Settings</h2>
        <button type="button" className="link" onClick={onClose}>
          Done
        </button>
      </div>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Appearance</h3>
        </div>
        <div className="stack">
          <div>
            <span className="field-label">Theme</span>
            <div className="segmented segmented-3" role="group" aria-label="Theme">
              {THEMES.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="segment"
                  aria-pressed={theme === id}
                  onClick={() => onSetTheme(id)}
                >
                  {THEME_LABELS[id]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="field-label">Accent colour</span>
            <div className="swatches">
              {ACCENTS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="swatch"
                  aria-label={a.name}
                  aria-pressed={accent === a.id}
                  style={{ background: a.base }}
                  onClick={() => onSetAccent(a.id)}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Reminders</h3>
        </div>
        <div className="stack">
          {isNative() ? null : (
            <p className="hint">
              Reminders only work in the Xcode-installed app, not in the browser or the home-screen app.
            </p>
          )}

          <label className="toggle-row">
            <span>
              <span className="toggle-title">Money waiting to be moved</span>
              <span className="toggle-note">
                A nudge on Sunday evening if something you logged has sat in your current account
                for over a week.
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifications.transfers}
              onChange={async (e) => {
                const on = e.target.checked;
                if (on && !(await requestNotificationPermission())) {
                  setPermissionDenied(true);
                  return;
                }
                setPermissionDenied(false);
                onSetNotifications({ ...notifications, transfers: on });
              }}
            />
          </label>

          <label className="toggle-row">
            <span>
              <span className="toggle-title">Your week</span>
              <span className="toggle-note">
                A Sunday summary of what you put aside.
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifications.weekly}
              onChange={async (e) => {
                const on = e.target.checked;
                if (on && !(await requestNotificationPermission())) {
                  setPermissionDenied(true);
                  return;
                }
                setPermissionDenied(false);
                onSetNotifications({ ...notifications, weekly: on });
              }}
            />
          </label>

          <label className="toggle-row">
            <span>
              <span className="toggle-title">Streak reminder</span>
              <span className="toggle-note">
                At 8pm, only on days you have a streak going and nothing logged yet.
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifications.streak}
              onChange={async (e) => {
                const on = e.target.checked;
                if (on && !(await requestNotificationPermission())) {
                  setPermissionDenied(true);
                  return;
                }
                setPermissionDenied(false);
                onSetNotifications({ ...notifications, streak: on });
              }}
            />
          </label>

          <label className="toggle-row">
            <span>
              <span className="toggle-title">Habit reminder</span>
              <span className="toggle-note">
                On days a habit is due and not ticked yet. Tap “Log it” on the notification to
                log it without opening the app.
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifications.habits}
              onChange={async (e) => {
                const on = e.target.checked;
                if (on && !(await requestNotificationPermission())) {
                  setPermissionDenied(true);
                  return;
                }
                setPermissionDenied(false);
                onSetNotifications({ ...notifications, habits: on });
              }}
            />
          </label>

          {notifications.habits ? (
            <div className="toggle-sub">
              <label className="field-label" htmlFor="habit-hour">
                Remind me at
              </label>
              <select
                id="habit-hour"
                className="control"
                value={notifications.habitHour}
                onChange={(e) =>
                  onSetNotifications({ ...notifications, habitHour: Number(e.target.value) })
                }
              >
                {Array.from({ length: 18 }, (_, i) => i + 6).map((h) => (
                  <option key={h} value={h}>
                    {`${String(h).padStart(2, '0')}:00`}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {permissionDenied ? (
            <p className="error">
              Notifications are turned off for this app. Turn them on in your phone's settings
              first.
            </p>
          ) : null}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Your name</h3>
        </div>
        <div className="stack">
          <p className="hint">
            Shown next to the wins you log on shared goals, so the other person can see who saved
            what. It is not used anywhere else.
          </p>
          <input
            className="control"
            type="text"
            placeholder="Your name"
            value={name}
            maxLength={24}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
          />
          <button
            type="button"
            className="btn"
            disabled={!name.trim() || name.trim() === member?.name}
            onClick={() => {
              onSetName(name.trim());
              setSaved(true);
            }}
          >
            {saved ? 'Saved' : 'Save name'}
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Currency</h3>
          <span className="card-note">{CURRENCIES[currency].label}</span>
        </div>
        <div className="chips">
          {CURRENCY_CODES.map((code) => (
            <button
              key={code}
              type="button"
              className="chip"
              aria-pressed={currency === code}
              onClick={() => onCurrencyChange(code)}
            >
              {CURRENCIES[code].symbol} {code}
            </button>
          ))}
        </div>
        <p className="hint" style={{ marginTop: 12 }}>
          Changing this relabels existing amounts. It does not convert them.
        </p>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Your bank</h3>
          {bankLink ? <span className="card-note">{hostOf(bankLink)}</span> : null}
        </div>
        <div className="stack">
          <p className="hint">
            Paste your own bank's web address and a shortcut appears next to the transfer
            reminder. This app never touches your money or your login. The link stays on this
            phone and is never shared with anyone you share a goal with.
          </p>
          <input
            className="control"
            type="url"
            inputMode="url"
            autoCapitalize="off"
            placeholder="https://"
            value={bank}
            onChange={(e) => {
              setBank(e.target.value);
              setBankError('');
            }}
          />
          {bankError ? <p className="error">{bankError}</p> : null}
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (bank.trim() === '') {
                onSetBankLink(null);
                setBankError('');
                return;
              }
              const parsed = normalizeBankLink(bank);
              if (!parsed) {
                setBankError('That needs to be a full https:// web address.');
                return;
              }
              onSetBankLink({ url: parsed.url });
              setBank(parsed.url);
              setBankError('');
            }}
          >
            {bank.trim() === '' ? 'Remove link' : 'Save link'}
          </button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Backup</h3>
        </div>
        <div className="stack">
          <p className="hint">
            Your book lives on this phone. If you clear your browser or leave the app unused for a
            while, iOS can delete it. Save a copy somewhere safe now and then.
          </p>

          <button type="button" className="btn" onClick={exportBackup}>
            Save a copy
          </button>

          <button type="button" className="btn btn-ghost" onClick={exportCsv}>
            Export as spreadsheet (CSV)
          </button>

          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              readFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {pending ? (
            <div className="restore-panel">
              <p className="hint">
                That file has {pending.entries.length} wins and {pending.goals.length} goals. Add
                them to what you already have, or start over from the file?
              </p>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onRestore(pending, 'merge');
                  setPending(null);
                  setMessage('Restored and merged.');
                }}
              >
                Add to my book
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  onRestore(pending, 'replace');
                  setPending(null);
                  setMessage('Book replaced with the file.');
                }}
              >
                Replace my book
              </button>
              <button type="button" className="link" onClick={() => setPending(null)}>
                Cancel
              </button>
            </div>
          ) : pasting ? (
            <div className="restore-panel">
              <textarea
                className="control"
                rows={4}
                placeholder="Paste the copied backup here"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-ghost"
                disabled={pasted.trim() === ''}
                onClick={readPasted}
              >
                Use this copy
              </button>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setPasting(false);
                  setPasted('');
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => fileInput.current?.click()}
              >
                Restore from a file
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setPasting(true)}>
                Paste a copy
              </button>
            </>
          )}

          {message ? <p className="preview">{message}</p> : null}
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h3 className="card-title">Your data</h3>
        </div>
        <div className="stack">
          <p className="hint">
            Everything is kept on this device. Only the goals you choose to share leave your phone,
            and only that goal and its entries go with them.
          </p>

          {confirmErase ? (
            <div className="confirm-box">
              <p className="hint">
                Erase every goal, win and setting on this phone? Save a copy first if you might want
                it back.
              </p>

              {sharedGoals.length > 0 ? (
                <div className="erase-shared">
                  <span className="field-label">Goals you share</span>
                  <p className="hint">
                    These live on the other person's phone too. By default they keep theirs and only
                    your copy goes — along with the code, so you could not get back in. Tick one to
                    delete it for both of you.
                  </p>
                  {sharedGoals.map((goal) => {
                    const picked = alsoDelete.includes(goal.id);
                    return (
                      <label key={goal.id} className="toggle-row">
                        <span>
                          <span className="toggle-title">
                            {goal.emoji ? `${goal.emoji} ` : ''}
                            {goal.name}
                          </span>
                          <span className="toggle-note">
                            {picked
                              ? 'Will be deleted for both of you.'
                              : 'The other person carries on with it.'}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          aria-label={`Also delete the shared copy of ${goal.name}`}
                          checked={picked}
                          onChange={(e) =>
                            setAlsoDelete((prev) =>
                              e.target.checked
                                ? [...prev, goal.id]
                                : prev.filter((id) => id !== goal.id)
                            )
                          }
                        />
                      </label>
                    );
                  })}
                </div>
              ) : null}

              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const codes = sharedGoals
                    .filter((goal) => alsoDelete.includes(goal.id))
                    .map((goal) => goal.share.code);
                  onEraseEverything(codes);
                  setConfirmErase(false);
                  setAlsoDelete([]);
                  setMessage('Everything on this device was erased.');
                }}
              >
                Yes, erase everything
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setConfirmErase(false);
                  setAlsoDelete([]);
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmErase(true)}>
              Erase everything on this device
            </button>
          )}
        </div>
      </section>

      <button type="button" className="btn btn-ghost settings-close" onClick={onClose}>
        Close settings
      </button>

      <p className="build-stamp">
        <button type="button" className="link" onClick={() => openExternal(PRIVACY_URL)}>
          Privacy
        </button>
        <br />
        {buildStamp()}
      </p>
    </>
  );
}
