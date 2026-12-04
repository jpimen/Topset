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
  return { checkin_date, bodyweight: null, bodyweight_unit, sleep_quality: null, sleep_hours: null, protein_grams: null, calories_kcal: null, carbs_grams: null, fatigue_level: null, stress_level: null, mood_level: null, workout_performance: null };
}

function draftFromEntry(entry: DailyCheckIn): DailyCheckInDraft {
  return { id: entry.id, checkin_date: entry.checkin_date, bodyweight: entry.bodyweight, bodyweight_unit: entry.bodyweight_unit, sleep_quality: entry.sleep_quality, sleep_hours: entry.sleep_hours, protein_grams: entry.protein_grams, calories_kcal: entry.calories_kcal, carbs_grams: entry.carbs_grams, fatigue_level: entry.fatigue_level, stress_level: entry.stress_level, mood_level: entry.mood_level, workout_performance: entry.workout_performance };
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
  const [savingKey, setSavingKey] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const refresh = useCallback(() => setRetryKey((value) => value + 1), []);

  useEffect(() => {
    if (!profile?.id) { setLoading(false); return; }
    let active = true;
    setLoading(true); setError('');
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
    const key = `new:${crypto.randomUUID()}`;
    setDrafts((current) => ({ ...current, [key]: emptyEntry(localToday(), profile?.unit ?? 'kg') }));
    setSavedMessage('');
  };

  const updateDraft = <Key extends keyof DailyCheckInDraft>(key: string, field: Key, value: DailyCheckInDraft[Key]) => {
    setDrafts((current) => {
      const saved = entries.find((entry) => entry.id === key);
      const base = current[key] ?? (saved ? draftFromEntry(saved) : emptyEntry(localToday(), profile?.unit ?? 'kg'));
      return { ...current, [key]: { ...base, [field]: value } };
    });
    setSavedMessage('');
  };

  const save = async (key: string) => {
    if (!profile?.id) return;
    const currentDraft = drafts[key] ?? (entries.find((entry) => entry.id === key) ? draftFromEntry(entries.find((entry) => entry.id === key)!) : null);
    if (!currentDraft) return;
    setSavingKey(key); setError(''); setSavedMessage('');
    try {
      const saved = await saveDailyCheckIn({ ...currentDraft, ...(key.startsWith('new:') ? {} : { id: key }), athlete_id: profile.id });
      setEntries((current) => [...current.filter((entry) => entry.id !== saved.id), saved].sort((a, b) => b.checkin_date.localeCompare(a.checkin_date) || (b.created_at ?? '').localeCompare(a.created_at ?? '')));
      setDrafts((current) => { const next = { ...current }; delete next[key]; return next; });
      setSavedMessage(`${displayDate(saved.checkin_date)} check-in saved.`);
    } catch (cause) {
      console.error('Daily check-in could not be saved.', cause);
      setError(`The ${displayDate(currentDraft.checkin_date)} check-in could not be saved. Your entries are still here; try again.`);
    } finally { setSavingKey(''); }
  };

  const newKeys = Object.keys(drafts).filter((key) => key.startsWith('new:'));
  const cards = [
    ...entries.map((entry) => ({ key: entry.id, date: drafts[entry.id]?.checkin_date ?? entry.checkin_date })),
    ...newKeys.map((key) => ({ key, date: drafts[key].checkin_date })),
  ].sort((a, b) => b.date.localeCompare(a.date) || b.key.localeCompare(a.key));

  return <main className="athlete-page">
    <header className="athlete-page-heading"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Add as many check-in tables as you need. Your linked coach can review each saved entry.</p></div>
      <button className="button button-primary" type="button" onClick={addToday} disabled={loading || Boolean(error)}>Add</button>
    </header>
    {error && <p className="inline-error" role="alert">{error}<button className="button button-secondary" type="button" onClick={refresh}>Try again</button></p>}
    {savedMessage && <p className="inline-state" role="status">{savedMessage}</p>}
    {loading && <div className="dashboard-skeleton" aria-label="Loading daily check-ins" />}
    {!loading && !cards.length && !error && <section className="coach-panel empty-state"><h2>No daily check-ins yet</h2><p>Select Add to create a check-in table for today.</p></section>}
    <div className="day-stack">{cards.map(({ key, date }) => {
      const entry = entries.find((row) => row.id === key);
      const draft = drafts[key] ?? (entry ? draftFromEntry(entry) : null);
      if (!draft) return null;
      const idPrefix = `daily-${key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
      const isSaving = savingKey === key;
      const hasValues = Object.entries(draft).some(([field, value]) => field !== 'id' && field !== 'bodyweight_unit' && field !== 'checkin_date' && value !== null);
      const input = (field: 'protein_grams' | 'calories_kcal' | 'carbs_grams', label: string, min: string, max: string, step: string, suffix: string) => <tr key={field}><th scope="row"><label htmlFor={`${idPrefix}-${field}`}>{label}</label></th><td><div className="athlete-checkin-quantity"><input id={`${idPrefix}-${field}`} type="number" min={min} max={max} step={step} value={draft[field] ?? ''} onChange={(event) => updateDraft(key, field, numberValue(event))} placeholder="—" /><span>{suffix}</span></div></td></tr>;
      return <section className="coach-panel athlete-checkin-panel" key={key} aria-labelledby={`${idPrefix}-title`}>
        <header className="athlete-checkin-heading"><p className="eyebrow">DAILY CHECK-IN</p><h2 id={`${idPrefix}-title`}>{displayDate(date)}</h2><p>Recovery, bodyweight, nutrition, and training</p></header>
        <fieldset className="athlete-checkin-fields" disabled={isSaving || loading}>
          <table className="athlete-checkin-table"><caption className="visually-hidden">Daily health and recovery check-in for {displayDate(date)}</caption><thead><tr><th scope="col">Metric</th><th scope="col">Entry</th></tr></thead><tbody>
            <tr><th scope="row"><label htmlFor={`${idPrefix}-bodyweight`}>Bodyweight</label></th><td><div className="athlete-checkin-weight"><input id={`${idPrefix}-bodyweight`} type="number" min="0.1" max="500" step="0.1" value={draft.bodyweight ?? ''} onChange={(event) => updateDraft(key, 'bodyweight', numberValue(event))} placeholder="—" /><select aria-label="Bodyweight unit" value={draft.bodyweight_unit} onChange={(event) => updateDraft(key, 'bodyweight_unit', event.currentTarget.value as 'kg' | 'lb')}><option value="kg">kg</option><option value="lb">lb</option></select></div></td></tr>
            <tr><th scope="row"><label htmlFor={`${idPrefix}-sleep-quality`}>Sleep quality</label></th><td><select id={`${idPrefix}-sleep-quality`} value={draft.sleep_quality ?? ''} onChange={(event) => updateDraft(key, 'sleep_quality', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose rating</option>{sleepQualityOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></td></tr>
            <tr><th scope="row"><label htmlFor={`${idPrefix}-sleep-hours`}>Sleep hours</label></th><td><select id={`${idPrefix}-sleep-hours`} value={draft.sleep_hours ?? ''} onChange={(event) => updateDraft(key, 'sleep_hours', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose hours</option>{sleepHourOptions.map((value) => <option key={value} value={value}>{value} {value === 1 ? 'hour' : 'hours'}</option>)}</select></td></tr>
            {input('protein_grams', 'Protein', '0', '1000', '1', 'g')}{input('calories_kcal', 'Calories', '0', '20000', '1', 'kcal')}{input('carbs_grams', 'Carbohydrates', '0', '2000', '1', 'g')}
            <tr><th scope="row"><label htmlFor={`${idPrefix}-fatigue`}>Fatigue</label></th><td><select id={`${idPrefix}-fatigue`} value={draft.fatigue_level ?? ''} onChange={(event) => updateDraft(key, 'fatigue_level', event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose rating</option>{Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value} value={value}>{value} · {value === 1 ? 'Very fresh' : value === 10 ? 'Very fatigued' : 'Fatigue level'}</option>)}</select></td></tr>
            {(['stress_level', 'mood_level', 'workout_performance'] as const).map((field) => {
              const labels = field === 'stress_level' ? ['Very low', 'Low', 'Moderate', 'High', 'Very high'] : field === 'mood_level' ? ['Very low', 'Low', 'Okay', 'Good', 'Very good'] : ['Very poor', 'Poor', 'Okay', 'Good', 'Excellent'];
              const label = field === 'stress_level' ? 'Stress' : field === 'mood_level' ? 'Mood' : 'Workout performance';
              return <tr key={field}><th scope="row"><label htmlFor={`${idPrefix}-${field}`}>{label}</label></th><td><select id={`${idPrefix}-${field}`} value={draft[field] ?? ''} onChange={(event) => updateDraft(key, field, event.currentTarget.value ? Number(event.currentTarget.value) : null)}><option value="">Choose rating</option>{labels.map((text, index) => <option key={index + 1} value={index + 1}>{index + 1} · {text}</option>)}</select></td></tr>;
            })}
          </tbody></table>
        </fieldset>
        <div className="athlete-checkin-actions"><span className="checkin-status" role="status">{drafts[key] ? 'Unsaved changes' : 'Saved'}</span><button className="button button-primary" type="button" onClick={() => void save(key)} disabled={isSaving || !hasValues}>{isSaving ? 'Saving…' : 'Save check-in'}</button></div>
      </section>;
    })}</div>
  </main>;
}
