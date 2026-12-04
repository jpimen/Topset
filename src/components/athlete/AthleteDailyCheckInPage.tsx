import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { listDailyCheckIns, saveDailyCheckIn, type DailyCheckIn, type DailyCheckInDraft } from '../../lib/athlete/dailyCheckIns';

const sleepQualityOptions = [[1, '1 · Very poor'], [2, '2 · Poor'], [3, '3 · Okay'], [4, '4 · Good'], [5, '5 · Excellent']] as const;
const sleepHourOptions = Array.from({ length: 33 }, (_, index) => index / 2);

function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function emptyEntry(checkin_date: string, bodyweight_unit: 'kg' | 'lb'): DailyCheckInDraft {
  return { checkin_date, bodyweight: null, bodyweight_unit, sleep_quality: null, sleep_hours: null, protein_grams: null, calories_kcal: null, carbs_grams: null, fatigue_level: null };
}

function numberValue(event: ChangeEvent<HTMLInputElement>) {
  return event.currentTarget.value === '' ? null : Number(event.currentTarget.value);
}

function displayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

export function AthleteDailyCheckInPage() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState<DailyCheckIn[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DailyCheckInDraft>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [savingDate, setSavingDate] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const today = localToday();
  const refresh = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    if (!profile?.id) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError('');
    void listDailyCheckIns(profile.id).then((rows) => {
      if (!active) return;
      setEntries(rows);
      setDrafts({});
    }).catch((cause) => {
      console.error('Daily check-ins could not be loaded.', cause);
      if (active) setError('Daily check-ins could not be loaded. Check your connection and try again.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [profile?.id, retryKey]);

  const addToday = () => {
    if (entries.some((entry) => entry.checkin_date === today) || drafts[today]) return;
    setDrafts((current) => ({ ...current, [today]: emptyEntry(today, profile?.unit ?? 'kg') }));
    setSavedMessage('');
  };

  const updateDraft = <Key extends keyof DailyCheckInDraft>(date: string, key: Key, value: DailyCheckInDraft[Key]) => {
    setDrafts((current) => {
      const saved = entries.find((entry) => entry.checkin_date === date);
      const base = current[date] ?? (saved ? {
        checkin_date: saved.checkin_date, bodyweight: saved.bodyweight, bodyweight_unit: saved.bodyweight_unit,
        sleep_quality: saved.sleep_quality, sleep_hours: saved.sleep_hours, protein_grams: saved.protein_grams,
        calories_kcal: saved.calories_kcal, carbs_grams: saved.carbs_grams, fatigue_level: saved.fatigue_level,
      } : emptyEntry(date, profile?.unit ?? 'kg'));
      return { ...current, [date]: { ...base, [key]: value } };
    });
    setSavedMessage('');
  };

  const save = async (date: string) => {
    if (!profile?.id || !drafts[date]) return;
    setSavingDate(date); setError(''); setSavedMessage('');
    try {
      const saved = await saveDailyCheckIn({ ...drafts[date], athlete_id: profile.id });
      setEntries((current) => [...current.filter((entry) => entry.checkin_date !== date), saved].sort((a, b) => b.checkin_date.localeCompare(a.checkin_date)));
      setDrafts((current) => { const next = { ...current }; delete next[date]; return next; });
      setSavedMessage(`${displayDate(date)} check-in saved.`);
    } catch (cause) {
      console.error('Daily check-in could not be saved.', cause);
      setError(`The ${displayDate(date)} check-in could not be saved. Your entries are still here; try again.`);
    } finally { setSavingDate(''); }
  };

  const dates = [...new Set([...entries.map((entry) => entry.checkin_date), ...Object.keys(drafts)])].sort((a, b) => b.localeCompare(a));
  return <main className="athlete-page">
    <header className="athlete-page-heading"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Add one recovery and nutrition check-in each day. Your linked coach can review saved entries.</p></div>
      <button className="button button-primary" type="button" onClick={addToday} disabled={loading || Boolean(error) || Boolean(drafts[today]) || entries.some((entry) => entry.checkin_date === today)}>Add</button>
    </header>
    {entries.some((entry) => entry.checkin_date === today) && <p className="inline-state">Today's check-in is already added. You can update it below.</p>}
    {error && <p className="inline-error" role="alert">{error}<button className="button button-secondary" type="button" onClick={refresh}>Try again</button></p>}
    {savedMessage && <p className="inline-state" role="status">{savedMessage}</p>}
    {loading && <div className="dashboard-skeleton" aria-label="Loading daily check-ins" />}
    {!loading && !dates.length && !error && <section className="coach-panel empty-state"><h2>No daily check-ins yet</h2><p>Select Add to create today's check-in.</p></section>}
    <div className="day-stack">{dates.map((date) => {
      const entry = entries.find((row) => row.checkin_date === date);
      const draft = drafts[date] ?? (entry ? { checkin_date: entry.checkin_date, bodyweight: entry.bodyweight, bodyweight_unit: entry.bodyweight_unit, sleep_quality: entry.sleep_quality, sleep_hours: entry.sleep_hours, protein_grams: entry.protein_grams, calories_kcal: entry.calories_kcal, carbs_grams: entry.carbs_grams, fatigue_level: entry.fatigue_level } : null);
      if (!draft) return null;
      const isSaving = savingDate === date;
      const input = (key: 'bodyweight' | 'protein_grams' | 'calories_kcal' | 'carbs_grams', label: string, min: string, max: string, step: string, suffix: string) => <tr key={key}><th scope="row"><label htmlFor={`daily-${date}-${key}`}>{label}</label></th><td><div className="athlete-checkin-quantity"><input id={`daily-${date}-${key}`} type="number" min={min} max={max} step={step} value={draft[key] ?? ''} onChange={(event) => updateDraft(date, key, numberValue(event))} placeholder="—" /><span>{suffix}</span></div></td></tr>;
      return <section className="coach-panel athlete-checkin-panel" key={date} aria-labelledby={`daily-checkin-${date}`}>
        <header className="athlete-checkin-heading"><p className="eyebrow">DAILY CHECK-IN</p><h2 id={`daily-checkin-${date}`}>{displayDate(date)}</h2><p>Recovery, bodyweight, and nutrition</p></header>
        <fieldset className="athlete-checkin-fields" disabled={isSaving || loading}>
          <table className="athlete-checkin-table"><caption className="visually-hidden">Daily health and recovery check-in for {displayDate(date)}</caption><thead><tr><th scope="col">Metric</th><th scope="col">Entry</th></tr></thead><tbody>
            <tr><th scope="row"><label htmlFor={`daily-${date}-bodyweight`}>Bodyweight</label></th><td><div className="athlete-checkin-weight"><input id={`daily-${date}-bodyweight`} type="number" min="0.1" max="500" step="0.1" value={draft.bodyweight ?? ''} onChange={(event) => updateDraft(date, 'bodyweight', numberValue(event))} placeholder="—" /><select aria-label="Bodyweight unit" value={draft.bodyweight_unit} onChange={(event) => updateDraft(date, 'bodyweight_unit', event.currentTarget.value as 'kg' | 'lb')}><option value="kg">kg</option><option value="lb">lb</option></select></div></td></tr>
            <tr><th scope="row"><label htmlFor={`daily-${date}-sleep-quality`}>Sleep quality</label></th><td><select id={`daily-${date}-sleep-quality`} value={draft.sleep_quality ?? ''} onChange={(event) => updateDraft(date, 'sleep_quality', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose rating</option>{sleepQualityOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td></tr>
            <tr><th scope="row"><label htmlFor={`daily-${date}-sleep-hours`}>Sleep hours</label></th><td><select id={`daily-${date}-sleep-hours`} value={draft.sleep_hours ?? ''} onChange={(event) => updateDraft(date, 'sleep_hours', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose hours</option>{sleepHourOptions.map((value) => <option key={value} value={value}>{value} {value === 1 ? 'hour' : 'hours'}</option>)}</select></td></tr>
            {input('protein_grams', 'Protein', '0', '1000', '1', 'g')}{input('calories_kcal', 'Calories', '0', '20000', '1', 'kcal')}{input('carbs_grams', 'Carbohydrates', '0', '2000', '1', 'g')}
            <tr><th scope="row"><label htmlFor={`daily-${date}-fatigue`}>Fatigue</label></th><td><select id={`daily-${date}-fatigue`} value={draft.fatigue_level ?? ''} onChange={(event) => updateDraft(date, 'fatigue_level', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose rating</option>{Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{value} · {value === 1 ? 'Very fresh' : value === 10 ? 'Very fatigued' : 'Fatigue level'}</option>)}</select></td></tr>
          </tbody></table>
        </fieldset>
        <div className="athlete-checkin-actions"><span className="checkin-status" role="status">{entry && !drafts[date] ? 'Saved' : 'Unsaved changes'}</span><button className="button button-primary" type="button" onClick={() => void save(date)} disabled={isSaving || !Object.entries(draft).some(([key, value]) => key !== 'bodyweight_unit' && key !== 'checkin_date' && value !== null)}>{isSaving ? 'Saving…' : 'Save check-in'}</button></div>
      </section>;
    })}</div>
  </main>;
}
