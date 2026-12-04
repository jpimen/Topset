import type { ProgramAssignment } from '../../lib/programAssignments';

export function ProgramRosterMark({ assignments, photoUrls, className = '' }: {
  assignments: readonly ProgramAssignment[];
  photoUrls: Record<string, string>;
  className?: string;
}) {
  const assigned = assignments.length > 0;
  const label = assigned
    ? `Assigned athletes: ${assignments.map((assignment) => assignment.athlete?.name ?? 'Athlete').join(', ')}`
    : undefined;

  return <div className={`${className}${assigned ? ' program-list-icon-assigned' : ''}`} role={assigned ? 'img' : undefined} aria-label={label} aria-hidden={assigned ? undefined : true}>
    {!assigned ? <><span>P</span><i /></> : assignments.length === 1 ? (() => {
      const athlete = assignments[0];
      return photoUrls[athlete.athlete_id]
        ? <img className="program-mark-avatar program-mark-avatar-single" src={photoUrls[athlete.athlete_id]} alt="" />
        : <span className="program-mark-avatar program-mark-avatar-single program-mark-avatar-fallback">{athlete.athlete?.name.slice(0, 1).toUpperCase() ?? 'A'}</span>;
    })() : <div className="program-avatar-stack" aria-hidden="true">{assignments.slice(0, 3).map((assignment, index) => <span key={assignment.id} className={`program-mark-avatar program-mark-avatar-stack-item program-mark-avatar-stack-${index}`}>
      {photoUrls[assignment.athlete_id] ? <img src={photoUrls[assignment.athlete_id]} alt="" /> : assignment.athlete?.name.slice(0, 1).toUpperCase() ?? 'A'}
    </span>)}{assignments.length > 3 && <span className="program-avatar-overflow">+{assignments.length - 3}</span>}</div>}
  </div>;
}
