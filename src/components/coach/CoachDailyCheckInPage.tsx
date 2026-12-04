import { useCallback, useEffect, useState } from 'react';
import { listCoachLinks } from '../../lib/coachAthletes';
import { listCoachDailyCheckIns, type DailyCheckIn } from '../../lib/athlete/dailyCheckIns';
import { useCoachId } from './useCoachId';

function displayDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function value(value: number | null, suffix = '') {
  return value === null ? '—' : `${value}${suffix}`;
}

export function CoachDailyCheckInPage() {
  const coachId = useCoachId();
  const [athletes, setAthletes] = useState<Array<{ id: string; name: string }>>([]);
  const [entries, setEntries] = useState<DailyCheckIn[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((current) => current + 1), []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const links = await listCoachLinks(coachId);
        const activeLinks = links.filter((link) => link.status === 'active' && link.athlete);
        const rows = await listCoachDailyCheckIns(activeLinks.map((link) => link.athlete_id));
        if (active) {
          setAthletes(activeLinks.map((link) => ({ id: link.athlete_id, name: link.athlete?.name ?? 'Athlete' })));
          setEntries(rows);
        }
      } catch (cause) {
        console.error('Athlete daily check-ins could not be loaded.', cause);
        if (active) setError('Daily check-ins could not be refreshed. Try again.');
      } finally { if (active) setLoading(false); }
    };
    void load();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void load(); }, 15000);
    const visible = () => { if (document.visibilityState === 'visible') void load(); };
    window.addEventListener('focus', visible);
    window.addEventListener('online', visible);
    return () => { active = false; window.clearInterval(timer); window.removeEventListener('focus', visible); window.removeEventListener('online', visible); };
  }, [coachId, refreshKey]);

  const nameById = new Map(athletes.map((athlete) => [athlete.id, athlete.name]));
  return <main className="coach-page">
    <header className="coach-page-header"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Review daily recovery and nutrition entries from your linked athletes.</p></div><button className="button button-secondary" type="button" onClick={refresh} disabled={loading}>Refresh</button></header>
    {error && <p className="inline-error" role="alert">{error}</p>}
    {loading && !entries.length && <div className="dashboard-skeleton" aria-label="Loading daily check-ins" />}
    {!loading && athletes.length === 0 && <section className="coach-panel empty-state"><h2>No linked athletes</h2><p>Daily check-ins appear here when athletes are linked to your account.</p></section>}
    {!loading && athletes.length > 0 && entries.length === 0 && !error && <section className="coach-panel empty-state"><h2>No daily check-ins yet</h2><p>Saved check-ins from your linked athletes will appear here.</p></section>}
    {entries.length > 0 && <div className="coach-panel coach-checkins-panel"><div className="coach-checkins-table-viewport" role="region" aria-label="Athlete daily check-ins" tabIndex={0}>
      <table className="coach-checkins-table coach-daily-checkins-table"><thead><tr><th scope="col">Athlete</th><th scope="col">Date</th><th scope="col">Bodyweight</th><th scope="col">Sleep quality</th><th scope="col">Sleep hours</th><th scope="col">Protein</th><th scope="col">Calories</th><th scope="col">Carbohydrates</th><th scope="col">Fatigue</th></tr></thead>
        <tbody>{entries.map((entry) => <tr key={`${entry.athlete_id}:${entry.checkin_date}`}><th scope="row">{nameById.get(entry.athlete_id) ?? 'Athlete'}</th><td>{displayDate(entry.checkin_date)}</td><td>{value(entry.bodyweight, entry.bodyweight === null ? '' : ` ${entry.bodyweight_unit}`)}</td><td>{value(entry.sleep_quality, entry.sleep_quality === null ? '' : '/5')}</td><td>{value(entry.sleep_hours, entry.sleep_hours === null ? '' : ' h')}</td><td>{value(entry.protein_grams, entry.protein_grams === null ? '' : ' g')}</td><td>{value(entry.calories_kcal, entry.calories_kcal === null ? '' : ' kcal')}</td><td>{value(entry.carbs_grams, entry.carbs_grams === null ? '' : ' g')}</td><td>{value(entry.fatigue_level, entry.fatigue_level === null ? '' : '/10')}</td></tr>)}</tbody>
      </table>
    </div></div>}
  </main>;
}
