import { useCallback, useEffect, useMemo, useState } from 'react';
import { listCoachLinks } from '../../lib/coachAthletes';
import { listCoachDailyCheckIns, type DailyCheckIn } from '../../lib/athlete/dailyCheckIns';
import { useCoachId } from './useCoachId';

function displayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function displayValue(value: number | null, suffix = '') {
  return value === null ? '—' : `${value}${suffix}`;
}

export function CoachDailyCheckInPage() {
  const coachId = useCoachId();
  const [athletes, setAthletes] = useState<Array<{ id: string; name: string }>>([]);
  const [entries, setEntries] = useState<DailyCheckIn[]>([]);
  const [selectedAthleteId, setSelectedAthleteId] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    let active = true;
    let refreshing = false;
    const load = async () => {
      if (refreshing) return;
      refreshing = true;
      setLoading(true); setError('');
      try {
        const links = await listCoachLinks(coachId);
        const activeLinks = links.filter((link) => link.status === 'active' && link.athlete);
        const rows = await listCoachDailyCheckIns(activeLinks.map((link) => link.athlete_id));
        if (active) {
          setAthletes(activeLinks.map((link) => ({ id: link.athlete_id, name: link.athlete?.name ?? 'Athlete' })));
          setEntries(rows);
          setSelectedAthleteId((current) => current !== 'all' && !activeLinks.some((link) => link.athlete_id === current) ? 'all' : current);
        }
      } catch (cause) {
        console.error('Athlete daily check-ins could not be loaded.', cause);
        if (active) setError('Daily check-ins could not be refreshed. Check the database migrations and try again.');
      } finally { refreshing = false; if (active) setLoading(false); }
    };
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 15000);
    const visible = () => { if (document.visibilityState === 'visible') void load(); };
    window.addEventListener('focus', visible);
    window.addEventListener('online', visible);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', visible); window.removeEventListener('online', visible); };
  }, [coachId, refreshKey]);

  const selectedEntries = useMemo(() => entries.filter((entry) => selectedAthleteId === 'all' || entry.athlete_id === selectedAthleteId), [entries, selectedAthleteId]);
  const entryCounts = useMemo(() => entries.reduce<Record<string, number>>((counts, entry) => ({ ...counts, [entry.athlete_id]: (counts[entry.athlete_id] ?? 0) + 1 }), {}), [entries]);
  const nameById = new Map(athletes.map((athlete) => [athlete.id, athlete.name]));

  return <main className="coach-page">
    <header className="coach-page-header"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Browse daily recovery and nutrition entries from your linked athletes.</p></div><button className="button button-secondary" type="button" onClick={refresh} disabled={loading}>Refresh</button></header>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <div className="coach-daily-checkins-layout">
      <aside className="coach-panel coach-daily-checkins-roster" aria-label="Athlete roster">
        <h2>Athletes</h2>
        <button type="button" className={`coach-daily-roster-item${selectedAthleteId === 'all' ? ' active' : ''}`} aria-pressed={selectedAthleteId === 'all'} onClick={() => setSelectedAthleteId('all')}><span>All athletes</span><span>{entries.length}</span></button>
        {athletes.map((athlete) => <button key={athlete.id} type="button" className={`coach-daily-roster-item${selectedAthleteId === athlete.id ? ' active' : ''}`} aria-pressed={selectedAthleteId === athlete.id} onClick={() => setSelectedAthleteId(athlete.id)}><span>{athlete.name}</span><span>{entryCounts[athlete.id] ?? 0}</span></button>)}
        {!loading && athletes.length === 0 && <p className="coach-daily-roster-empty">No linked athletes yet.</p>}
      </aside>
      <section className="coach-daily-checkins-results" aria-label="Daily check-in entries">
        {loading && !entries.length && <div className="dashboard-skeleton" aria-label="Loading daily check-ins" />}
        {!loading && !athletes.length && !error && <section className="coach-panel empty-state"><h2>No linked athletes</h2><p>Daily check-ins appear here when athletes are linked to your account.</p></section>}
        {!loading && athletes.length > 0 && !selectedEntries.length && !error && <section className="coach-panel empty-state"><h2>No daily check-ins yet</h2><p>{selectedAthleteId === 'all' ? 'Saved check-ins from your linked athletes will appear here.' : `${nameById.get(selectedAthleteId) ?? 'This athlete'} has not saved a check-in yet.`}</p></section>}
        {selectedEntries.length > 0 && <div className="coach-panel coach-checkins-panel"><div className="coach-checkins-table-viewport" role="region" aria-label="Athlete daily check-ins" tabIndex={0}>
          <table className="coach-checkins-table coach-daily-checkins-table"><thead><tr><th scope="col">Athlete</th><th scope="col">Date</th><th scope="col">Bodyweight</th><th scope="col">Sleep quality</th><th scope="col">Sleep hours</th><th scope="col">Protein</th><th scope="col">Calories</th><th scope="col">Carbohydrates</th><th scope="col">Fatigue</th><th scope="col">Stress</th><th scope="col">Mood</th><th scope="col">Workout performance</th></tr></thead>
            <tbody>{selectedEntries.map((entry) => <tr key={entry.id}><th scope="row">{nameById.get(entry.athlete_id) ?? 'Athlete'}</th><td>{displayDate(entry.checkin_date)}</td><td>{displayValue(entry.bodyweight, entry.bodyweight === null ? '' : ` ${entry.bodyweight_unit}`)}</td><td>{displayValue(entry.sleep_quality, entry.sleep_quality === null ? '' : '/5')}</td><td>{displayValue(entry.sleep_hours, entry.sleep_hours === null ? '' : ' h')}</td><td>{displayValue(entry.protein_grams, entry.protein_grams === null ? '' : ' g')}</td><td>{displayValue(entry.calories_kcal, entry.calories_kcal === null ? '' : ' kcal')}</td><td>{displayValue(entry.carbs_grams, entry.carbs_grams === null ? '' : ' g')}</td><td>{displayValue(entry.fatigue_level, entry.fatigue_level === null ? '' : '/10')}</td><td>{displayValue(entry.stress_level, entry.stress_level === null ? '' : '/5')}</td><td>{displayValue(entry.mood_level, entry.mood_level === null ? '' : '/5')}</td><td>{displayValue(entry.workout_performance, entry.workout_performance === null ? '' : '/5')}</td></tr>)}</tbody>
          </table>
        </div></div>}
      </section>
    </div>
  </main>;
}
