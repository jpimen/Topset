import { useAuth } from '../../auth/AuthProvider';
import { AthleteWorkoutCheckInPanel } from './AthleteWorkoutCheckInPanel';
import { useAthleteProgram } from './useAthleteProgram';

export function AthleteDailyCheckInPage() {
  const { profile } = useAuth();
  const { result, loading, error, refresh, offline, verifiedAt, warning } = useAthleteProgram(profile?.id);

  return <main className="athlete-page">
    <header className="athlete-page-heading"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Record recovery and nutrition for each training day in your assigned program.</p></div></header>
    {offline && <p className="inline-state" role="status">Program copy last verified {new Date(verifiedAt!).toLocaleString()}. Check-ins require a connection.</p>}
    {warning && <p className="inline-error" role="alert">{warning}</p>}
    {loading && !result && <div className="dashboard-skeleton" aria-label="Loading check-ins" />}
    {error && !result && <div className="coach-panel empty-state" role="alert"><h2>Check-ins unavailable</h2><p>{error}</p><button className="button button-secondary" type="button" onClick={refresh}>Try again</button></div>}
    {!loading && !error && !result && <section className="coach-panel empty-state"><h2>No assigned program yet</h2><p>Your check-ins will appear here after your coach assigns a program.</p></section>}
    {result && <>
      <p className="inline-state">{result.program.program.name} · {result.assignment.sync_mode === 'live' ? 'Live plan' : 'Saved snapshot'}</p>
      {result.program.weeks.flatMap((week) => week.days.map((day) => ({ week, day }))).length === 0
        ? <section className="coach-panel empty-state"><h2>No training days yet</h2><p>Your check-ins will appear here when your program has training days.</p></section>
        : <div className="day-stack">{result.program.weeks.flatMap((week) => week.days.map((day) => <section className="athlete-day-checkin-layout" key={day.id}>
          <div className="coach-panel athlete-program-day"><p className="eyebrow">{week.name}</p><h2>{day.name}</h2>{day.notes && <p className="athlete-coach-note">{day.notes}</p>}</div>
          {profile?.id && <AthleteWorkoutCheckInPanel athleteId={profile.id} assignmentId={result.assignment.id} dayId={day.id} dayName={day.name} defaultUnit={result.program.program.unit} />}
        </section>))}</div>}
    </>}
  </main>;
}
