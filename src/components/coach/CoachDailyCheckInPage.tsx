import { CoachWorkoutCheckInsPanel, CoachWorkoutCheckInsProvider, useCoachDailyCheckInDays } from './CoachWorkoutCheckInsPanel';

function DailyCheckInContent() {
  const { days, loading, hasAssignments } = useCoachDailyCheckInDays();
  return <main className="coach-page">
    <header className="coach-page-header"><div><p className="eyebrow">ATHLETE WELLNESS</p><h1>Daily Check-In</h1><p>Review recovery and nutrition check-ins for active assigned programs.</p></div></header>
    {loading && days.length === 0 && <div className="dashboard-skeleton" aria-label="Loading check-ins" />}
    {!loading && !hasAssignments && <section className="coach-panel empty-state"><h2>No assigned athletes</h2><p>Check-ins appear here after you assign a program to a linked athlete.</p></section>}
    {!loading && hasAssignments && days.length === 0 && <section className="coach-panel empty-state"><h2>No training days found</h2><p>The assigned program does not have any training days yet.</p></section>}
    {days.length > 0 && <div className="day-stack">{days.map((day) => <section key={day.id}>
      <p className="eyebrow">{day.weekName}</p>
      <CoachWorkoutCheckInsPanel dayId={day.id} dayName={day.name} />
    </section>)}</div>}
  </main>;
}

export function CoachDailyCheckInPage() {
  return <CoachWorkoutCheckInsProvider><DailyCheckInContent /></CoachWorkoutCheckInsProvider>;
}
