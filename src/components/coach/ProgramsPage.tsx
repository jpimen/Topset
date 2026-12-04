import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { archiveProgram, createProgram, duplicateProgram, listPrograms } from '../../lib/programs/repository';
import { listActiveAssignments, assignProgramToAthletes } from '../../lib/programAssignments';
import { listCoachLinks, relationshipErrorMessage, type CoachLink } from '../../lib/coachAthletes';
import { supabase } from '../../lib/supabase';
import { CoachPageHeader } from './CoachPageHeader';
import { useCoachId } from './useCoachId';

export function ProgramsPage() {
  const coachId = useCoachId();
  const navigate = useNavigate();
  const [programs, setPrograms] = useState<Awaited<ReturnType<typeof listPrograms>>>([]);
  const [assignments, setAssignments] = useState<Awaited<ReturnType<typeof listActiveAssignments>>>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [activeAthletes, setActiveAthletes] = useState<CoachLink[]>([]);
  const [programToAssign, setProgramToAssign] = useState<{ id: string; name: string } | null>(null);
  const [selectedAthleteId, setSelectedAthleteId] = useState('');
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [syncMode, setSyncMode] = useState<'live' | 'snapshot'>('live');

  const refresh = async () => {
    try {
      const [nextPrograms, nextAssignments] = await Promise.all([listPrograms(coachId), listActiveAssignments(coachId)]);
      setPrograms(nextPrograms);
      setAssignments(nextAssignments);
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => { void refresh(); }, [coachId]);

  useEffect(() => {
    let current = true;
    const paths = new Map<string, string>();
    assignments.forEach((assignment) => {
      if (assignment.athlete?.profile_photo_path) paths.set(assignment.athlete_id, assignment.athlete.profile_photo_path);
    });
    activeAthletes.forEach((link) => {
      if (link.athlete?.profile_photo_path) paths.set(link.athlete_id, link.athlete.profile_photo_path);
    });
    if (!supabase || !paths.size) {
      setPhotoUrls({});
      return () => { current = false; };
    }
    const storage = supabase;
    void Promise.all([...paths].map(async ([athleteId, path]) => {
      const { data, error: photoError } = await storage.storage.from('athlete-profile-photos').createSignedUrl(path, 3600);
      return photoError ? null : [athleteId, data.signedUrl] as const;
    })).then((results) => {
      if (current) setPhotoUrls(Object.fromEntries(results.filter((result): result is readonly [string, string] => result !== null)));
    });
    return () => { current = false; };
  }, [assignments, activeAthletes]);

  const assignmentsByProgram = useMemo(() => {
    const grouped = new Map<string, typeof assignments>();
    assignments.forEach((assignment) => {
      grouped.set(assignment.program_id, [...(grouped.get(assignment.program_id) ?? []), assignment]);
    });
    return grouped;
  }, [assignments]);
  const filtered = programs.filter((program) => program.name.toLowerCase().includes(search.trim().toLowerCase()));

  const makeProgram = async () => {
    setBusy(true);
    try { navigate(`/coach/programs/${await createProgram(coachId)}`); } catch { setError(true); } finally { setBusy(false); }
  };
  const makeCopy = async (id: string) => {
    setBusy(true);
    try { navigate(`/coach/programs/${await duplicateProgram(id, coachId)}`); } catch { setError(true); } finally { setBusy(false); }
  };
  const archive = async (id: string, name: string) => {
    if (!window.confirm(`Archive “${name}”? It will leave the active program list.`)) return;
    setBusy(true);
    try { await archiveProgram(id); await refresh(); } catch { setError(true); } finally { setBusy(false); }
  };
  const openAssignment = async (program: { id: string; name: string }) => {
    setProgramToAssign(program);
    setSelectedAthleteId('');
    setAssignmentError('');
    setNotice('');
    try {
      setActiveAthletes((await listCoachLinks(coachId)).filter((link) => link.status === 'active'));
    } catch (cause) {
      setAssignmentError(relationshipErrorMessage(cause));
    }
  };
  const submitAssignment = async () => {
    if (!programToAssign || !selectedAthleteId || !startDate) return;
    setBusy(true);
    setAssignmentError('');
    try {
      await assignProgramToAthletes({ programId: programToAssign.id, athleteIds: [selectedAthleteId], startDate, syncMode });
      const athleteName = activeAthletes.find((link) => link.athlete_id === selectedAthleteId)?.athlete?.name ?? 'athlete';
      setNotice(`${programToAssign.name} assigned to ${athleteName}.`);
      setProgramToAssign(null);
      await refresh();
    } catch (cause) {
      setAssignmentError(relationshipErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return <main className="coach-page programs-page">
    <CoachPageHeader eyebrow="COACH WORKSPACE / PROGRAMS" title="Programs" description="Build and maintain your training plans." actions={<button className="button button-primary" disabled={busy} onClick={() => void makeProgram()}>+ New program</button>} />
    <section className="coach-panel programs-panel">
      <div className="list-toolbar programs-toolbar"><div className="programs-list-heading"><p className="eyebrow">PROGRAM LIBRARY</p><span className="result-count">{filtered.length} {filtered.length === 1 ? 'program' : 'programs'}</span></div><label className="search-field"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search programs" aria-label="Search programs" /></label></div>
      {error && <div className="inline-state error-state" role="alert">A program action failed. Check your connection and retry.</div>}
      {notice && <div className="inline-state" role="status">{notice}</div>}
      {programs.length === 0 && !error ? <div className="empty-state"><span className="empty-state-mark">+</span><h2>No programs yet</h2><p>Create your first program, then add weeks, days, and exercises in the builder.</p><button className="button button-primary" disabled={busy} onClick={() => void makeProgram()}>Create a program</button></div>
        : filtered.length === 0 ? <div className="empty-state"><h2>No matching programs</h2><p>Try a different search.</p></div>
          : <div className="program-list" role="list">{filtered.map((program) => {
            const programAssignments = assignmentsByProgram.get(program.id) ?? [];
            return <article className="program-list-row" key={program.id} role="listitem">
              <div className={`program-list-icon${programAssignments.length ? ' program-list-icon-assigned' : ''}`} role={programAssignments.length ? 'img' : undefined} aria-label={programAssignments.length ? `Assigned athletes: ${programAssignments.map((assignment) => assignment.athlete?.name ?? 'Athlete').join(', ')}` : undefined} aria-hidden={programAssignments.length ? undefined : true}>
                {programAssignments.length === 0 ? <><span>P</span><i /></> : programAssignments.length === 1 ? (() => {
                  const athlete = programAssignments[0];
                  return photoUrls[athlete.athlete_id]
                    ? <img className="program-mark-avatar program-mark-avatar-single" src={photoUrls[athlete.athlete_id]} alt="" />
                    : <span className="program-mark-avatar program-mark-avatar-single program-mark-avatar-fallback">{athlete.athlete?.name.slice(0, 1).toUpperCase() ?? 'A'}</span>;
                })() : <div className="program-avatar-stack" aria-hidden="true">{programAssignments.slice(0, 3).map((assignment, index) => <span key={assignment.id} className={`program-mark-avatar program-mark-avatar-stack-item program-mark-avatar-stack-${index}`}>
                  {photoUrls[assignment.athlete_id] ? <img src={photoUrls[assignment.athlete_id]} alt="" /> : assignment.athlete?.name.slice(0, 1).toUpperCase() ?? 'A'}
                </span>)}{programAssignments.length > 3 && <span className="program-avatar-overflow">+{programAssignments.length - 3}</span>}</div>}
              </div>
              <div className="program-list-main">
                <div className="program-card-heading"><div><Link className="program-card-title" to={`/coach/programs/${program.id}`}>{program.name}</Link><p className="program-card-meta"><span>{program.unit.toUpperCase()}</span><span className="program-meta-divider" aria-hidden="true">/</span><span>Updated {new Date(program.updated_at).toLocaleDateString()}</span></p></div><span className={`program-assignment-count${programAssignments.length ? ' has-assignees' : ''}`}>{programAssignments.length} {programAssignments.length === 1 ? 'athlete' : 'athletes'}</span></div>
                {programAssignments.length ? <div className="program-assigned-athletes" aria-label={`${programAssignments.length} athletes assigned to ${program.name}`}>
                  {programAssignments.map((assignment) => <div className="program-assigned-athlete" key={assignment.id}>
                    <span><strong>{assignment.athlete?.name ?? 'Athlete'}</strong><small>{[assignment.athlete?.category || 'Athlete', assignment.athlete?.sex ? assignment.athlete.sex[0].toUpperCase() + assignment.athlete.sex.slice(1) : null, assignment.athlete?.weight_class || null].filter(Boolean).join(' · ')}</small></span>
                  </div>)}
                </div> : <div className="program-roster-empty"><span className="program-roster-empty-mark" aria-hidden="true">+</span><span>No athletes assigned yet</span><span className="program-roster-empty-hint">Assign this program to start a roster</span></div>}
              </div>
              <div className="program-row-actions"><button className="button button-primary" disabled={busy} onClick={() => void openAssignment(program)}>Assign athlete</button><Link className="button button-secondary" to={`/coach/programs/${program.id}`}>Open program</Link><span className="program-action-divider" aria-hidden="true" /><button className="button button-quiet" disabled={busy} onClick={() => void makeCopy(program.id)}>Duplicate</button><button className="button button-quiet danger-quiet" disabled={busy} onClick={() => void archive(program.id, program.name)}>Archive</button></div>
            </article>;
          })}</div>}
    </section>
    {programToAssign && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setProgramToAssign(null); }}>
      <section className="exercise-dialog assignment-dialog" role="dialog" aria-modal="true" aria-labelledby="assignment-title">
        <div className="panel-heading"><div><p className="eyebrow">PROGRAM ASSIGNMENT</p><h2 id="assignment-title">Assign {programToAssign.name}</h2></div><button className="icon-button" aria-label="Close" disabled={busy} onClick={() => setProgramToAssign(null)}>×</button></div>
        {assignmentError && <p className="inline-error" role="alert">{assignmentError}</p>}
        <fieldset className="assignment-athletes"><legend className="field-label">Choose one active athlete</legend>
          {activeAthletes.length ? activeAthletes.map((link) => <label key={link.id} className={`assignment-athlete-option${selectedAthleteId === link.athlete_id ? ' selected' : ''}`}>
            <input type="radio" name="assignment-athlete" value={link.athlete_id} checked={selectedAthleteId === link.athlete_id} onChange={() => setSelectedAthleteId(link.athlete_id)} />
            {photoUrls[link.athlete_id] ? <img className="assignment-athlete-avatar" src={photoUrls[link.athlete_id]} alt="" /> : <span className="assignment-athlete-avatar assignment-athlete-avatar-fallback" aria-hidden="true">{link.athlete?.name.slice(0, 1).toUpperCase() ?? 'A'}</span>}
            <span className="assignment-athlete-copy"><strong>{link.athlete?.name ?? 'Athlete'}</strong><small>{[link.athlete?.category || 'Athlete', link.athlete?.sex ? link.athlete.sex[0].toUpperCase() + link.athlete.sex.slice(1) : null, link.athlete?.weight_class || null, link.athlete?.team_name || null].filter(Boolean).join(' · ')}</small></span>
          </label>) : <p>No linked athletes yet. Approve a join request from the Athletes page first.</p>}
        </fieldset>
        <label className="form-field">Start date<input type="date" required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
        <label className="form-field">Edit behavior<select value={syncMode} onChange={(event) => setSyncMode(event.target.value as 'live' | 'snapshot')}><option value="live">Live — future coach edits sync</option><option value="snapshot">Snapshot — keep this version fixed</option></select></label>
        <p className="field-help">Assigning a new program ends this athlete’s previous active assignment.</p>
        <div className="dialog-actions"><button className="button button-secondary" disabled={busy} onClick={() => setProgramToAssign(null)}>Cancel</button><button className="button button-primary" disabled={busy || !selectedAthleteId || !activeAthletes.length} onClick={() => void submitAssignment()}>{busy ? 'Assigning…' : 'Assign to athlete'}</button></div>
      </section>
    </div>}
  </main>;
}
