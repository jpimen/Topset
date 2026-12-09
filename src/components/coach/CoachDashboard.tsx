import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCoachSummary } from '../../lib/programs/repository';
import { listActiveAssignments, type ProgramAssignment } from '../../lib/programAssignments';
import { supabase } from '../../lib/supabase';
import { CoachPageHeader } from './CoachPageHeader';
import { ProgramRosterMark } from './ProgramRosterMark';
import { useCoachId } from './useCoachId';

export function CoachDashboard() {
  const coachId = useCoachId();
  const [summary, setSummary] = useState<Awaited<ReturnType<typeof getCoachSummary>> | null>(null);
  const [assignments, setAssignments] = useState<ProgramAssignment[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [programsWithUpdates, setProgramsWithUpdates] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => { let active = true; void getCoachSummary(coachId).then((value) => active && setSummary(value)).catch(() => active && setError(true)); return () => { active = false; }; }, [coachId]);
  useEffect(() => {
    let active = true;
    void listActiveAssignments(coachId).then((nextAssignments) => { if (active) setAssignments(nextAssignments); })
      .catch(() => { if (active) setAssignments([]); });
    return () => { active = false; };
  }, [coachId]);
  useEffect(() => {
    if (!supabase || !assignments.length) { setProgramsWithUpdates(0); return; }
    let active = true;
    const byAssignment = new Map(assignments.map((item) => [item.id, item.program_id]));
    void supabase.from('week_training_completions').select('assignment_id').in('assignment_id', [...byAssignment.keys()])
      .then(({ data, error: queryError }) => {
        if (active && !queryError) setProgramsWithUpdates(new Set((data ?? []).map((row) => byAssignment.get(row.assignment_id)).filter(Boolean)).size);
      });
    return () => { active = false; };
  }, [assignments]);
  useEffect(() => {
    let active = true;
    const recentProgramIds = new Set(summary?.recent.map((program) => program.id) ?? []);
    const paths = assignments.flatMap((assignment) => recentProgramIds.has(assignment.program_id) && assignment.athlete?.profile_photo_path
      ? [[assignment.athlete_id, assignment.athlete.profile_photo_path] as const]
      : []);
    if (!supabase || !paths.length) { setPhotoUrls({}); return () => { active = false; }; }
    const storage = supabase;
    void Promise.all(paths.map(async ([athleteId, path]) => {
      const { data, error: photoError } = await storage.storage.from('athlete-profile-photos').createSignedUrl(path, 3600);
      return photoError ? null : [athleteId, data.signedUrl] as const;
    })).then((results) => {
      if (active) setPhotoUrls(Object.fromEntries(results.filter((result): result is readonly [string, string] => result !== null)));
    });
    return () => { active = false; };
  }, [assignments, summary]);
  const assignmentsByProgram = useMemo(() => {
    const grouped = new Map<string, ProgramAssignment[]>();
    assignments.forEach((assignment) => grouped.set(assignment.program_id, [...(grouped.get(assignment.program_id) ?? []), assignment]));
    return grouped;
  }, [assignments]);
  return <main className="coach-page dashboard-page">
    <CoachPageHeader eyebrow="COACH WORKSPACE / OVERVIEW" title="Dashboard" description="Your programs and roster at a glance." actions={<Link className="button button-primary" to="/coach/programs">Open programs <span aria-hidden="true">→</span></Link>} />
    {error ? <div className="inline-state error-state" role="alert">We could not load your dashboard. Refresh to try again.</div> : !summary ? <div className="dashboard-skeleton" aria-label="Loading dashboard" /> : <>
      <section className="metric-cards" aria-label="Workspace counts"><article><span>PROGRAMS</span><strong>{summary.programCount}</strong><small>Active program documents</small></article><article><span>ACTIVE ATHLETES</span><strong>{summary.athleteCount}</strong><small>Roster links available</small></article><article><span>PROGRAMS WITH COMPLETIONS</span><strong>{programsWithUpdates}</strong><small>Programs with a completed training week</small></article></section>
      <section className="coach-panel recent-programs"><div className="panel-heading"><div><p className="eyebrow">RECENT WORK</p><h2>Recently updated programs</h2></div><Link to="/coach/programs">View all <span aria-hidden="true">→</span></Link></div>
        {summary.recent.length ? <div className="recent-list">{summary.recent.map((program) => <Link className="recent-program" key={program.id} to={`/coach/programs/${program.id}`}><ProgramRosterMark className="recent-program-icon program-mark-compact" assignments={assignmentsByProgram.get(program.id) ?? []} photoUrls={photoUrls} /><span><strong>{program.name}</strong><small>{program.unit.toUpperCase()} · Updated {new Date(program.updated_at).toLocaleDateString()}</small></span><b aria-hidden="true">→</b></Link>)}</div> : <div className="empty-state compact-empty"><span className="empty-state-mark">＋</span><h3>Your first program starts here</h3><p>Create a program to begin building training weeks and sessions.</p><Link className="button button-primary" to="/coach/programs">Create a program</Link></div>}
      </section>
    </>}
  </main>;
}
