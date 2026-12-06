import { useEffect, useMemo, useState } from 'react';
import {
  getPhilippineRecordGenderLabel,
  parsePhilippineRecordSheet,
  PHILIPPINE_RECORD_DIVISIONS,
  PHILIPPINE_RECORD_SOURCES,
  type PhilippineRecordEntry,
  type PhilippineRecordGenderId,
  type PhilippineRecordSourceId,
} from '../lib/philippineRecords';

const RECORD_UPDATE_DATE = 'July 13, 2026';
const LIFTS = ['All lifts', 'Squat', 'Bench Press', 'Deadlift', 'Total'] as const;

export function PhilippineRecordsPage() {
  const [activeSourceId, setActiveSourceId] = useState<PhilippineRecordSourceId>('classic');
  const [activeDivisionId, setActiveDivisionId] = useState('open');
  const [activeGenderId, setActiveGenderId] = useState<PhilippineRecordGenderId>('men');
  const [activeLift, setActiveLift] = useState<(typeof LIFTS)[number]>('All lifts');
  const [query, setQuery] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const [records, setRecords] = useState<PhilippineRecordEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const activeSource = PHILIPPINE_RECORD_SOURCES.find(({ id }) => id === activeSourceId) ?? PHILIPPINE_RECORD_SOURCES[0];
  const availableDivisions = PHILIPPINE_RECORD_DIVISIONS.filter(({ sheets }) => sheets[activeSource.id]);
  const activeDivision = availableDivisions.find(({ id }) => id === activeDivisionId) ?? availableDivisions[0];
  const availableGenders = Object.entries(activeDivision?.sheets[activeSource.id] ?? {}) as [PhilippineRecordGenderId, string][];
  const activeGender = availableGenders.find(([id]) => id === activeGenderId) ?? availableGenders[0];
  const activeSheetId = activeGender?.[1] ?? '';

  useEffect(() => {
    if (!activeSheetId) return;
    const controller = new AbortController();
    const loadRecords = async () => {
      setLoading(true);
      setLoadError('');
      setRecords([]);
      try {
        const response = await fetch(`${activeSource.csvUrl}${activeSheetId}&topsetRefresh=${refreshCount}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);
        const csv = await response.text();
        const nextRecords = parsePhilippineRecordSheet(csv);
        setRecords(nextRecords);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Philippine powerlifting records could not be loaded.', error);
        setLoadError('Records could not be loaded. Check your connection and try again.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void loadRecords();
    return () => controller.abort();
  }, [activeSheetId, activeSource.csvUrl, refreshCount]);

  const visibleRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return records.filter((record) => {
      if (activeLift !== 'All lifts' && record.lift !== activeLift) return false;
      if (!normalizedQuery) return true;
      return [record.holder, record.team, record.weightClass, record.lift, record.venue]
        .some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
    });
  }, [activeLift, query, records]);

  const setDivision = (divisionId: string) => {
    setActiveDivisionId(divisionId);
    const division = availableDivisions.find(({ id }) => id === divisionId);
    const genders = division?.sheets[activeSource.id];
    const firstGender = Object.keys(genders ?? {})[0] as PhilippineRecordGenderId | undefined;
    setActiveGenderId(genders?.[activeGenderId] ? activeGenderId : firstGender ?? 'men');
    setActiveLift('All lifts');
    setQuery('');
  };

  return (
    <main className="philippine-records-page">
      <section className="philippine-records-panel" aria-labelledby="philippine-records-title">
        <header className="philippine-records-heading">
          <div>
            <p className="eyebrow">OFFICIAL FEDERATION RECORDS</p>
            <h1 id="philippine-records-title">Powerlifting records</h1>
            <p>Philippine national records by equipment, division, and gender. Records are shown from the federation's published sheets and include the holder, lift, weight class, and competition details.</p>
          </div>
          <button
            className="button button-secondary"
            type="button"
            disabled={loading}
            onClick={() => setRefreshCount((count) => count + 1)}
          >
            {loading ? 'Loading records...' : 'Refresh records'}
          </button>
        </header>

        <nav className="philippine-record-tabs" aria-label="Record equipment categories">
          {PHILIPPINE_RECORD_SOURCES.map((source) => (
            <button
              key={source.id}
              type="button"
              aria-pressed={activeSource.id === source.id}
              onClick={() => {
                setActiveSourceId(source.id);
                setActiveLift('All lifts');
                setQuery('');
              }}
            >
              {source.label}
            </button>
          ))}
        </nav>

        <article className="philippine-record-source" aria-labelledby="philippine-record-source-title">
          <div className="philippine-record-source-heading">
            <div>
              <h2 id="philippine-record-source-title">{activeSource.title}</h2>
              <p>Live records from the Philippine federation's {activeSource.id === 'classic' ? 'Classic / Raw' : 'Equipped'} workbook.</p>
              <p className="philippine-record-update">Last updated: {RECORD_UPDATE_DATE}, as reported by the spreadsheet.</p>
            </div>
            <a href={activeSource.sourceUrl} target="_blank" rel="noreferrer">Open source <span aria-hidden="true">↗</span></a>
          </div>

          <div className="philippine-record-controls">
            <div className="philippine-record-division-tabs" role="group" aria-label="Age and competition division">
              {availableDivisions.map((division) => (
                <button
                  key={division.id}
                  type="button"
                  aria-pressed={activeDivision.id === division.id}
                  onClick={() => setDivision(division.id)}
                >
                  {division.label}
                </button>
              ))}
            </div>
            {availableGenders.length > 1 && (
              <div className="philippine-record-gender-tabs" role="group" aria-label="Gender category">
                {availableGenders.map(([gender]) => (
                  <button key={gender} type="button" aria-pressed={activeGender[0] === gender} onClick={() => setActiveGenderId(gender)}>
                    {getPhilippineRecordGenderLabel(gender)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="philippine-record-table-heading">
            <div>
              <h3>{activeDivision.label} / {getPhilippineRecordGenderLabel(activeGender[0])}</h3>
              <p>{loading ? 'Loading the selected federation sheet...' : `${visibleRecords.length} record${visibleRecords.length === 1 ? '' : 's'}${activeLift === 'All lifts' ? '' : ` for ${activeLift}`}`}</p>
            </div>
            <div className="philippine-record-table-actions">
              <label className="philippine-record-search">
                <span>Search records</span>
                <input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="Name, team, class..." />
              </label>
            </div>
          </div>

          <div className="philippine-record-lift-tabs" role="group" aria-label="Filter records by lift">
            {LIFTS.map((lift) => (
              <button key={lift} type="button" aria-pressed={activeLift === lift} onClick={() => setActiveLift(lift)}>
                {lift}
              </button>
            ))}
          </div>

          {loadError ? (
            <p className="philippine-record-state philippine-record-error" role="alert">{loadError}</p>
          ) : loading ? (
            <p className="philippine-record-state" role="status">Loading records from the federation spreadsheet...</p>
          ) : visibleRecords.length === 0 ? (
            <p className="philippine-record-state" role="status">{records.length === 0 ? 'No records are listed in this sheet.' : 'No records match this search.'}</p>
          ) : (
            <div className="philippine-record-table-scroll" role="region" aria-label="Philippine national records table" tabIndex={0}>
              <table className="philippine-record-table">
                <thead>
                  <tr>
                    <th scope="col">Lift</th>
                    <th scope="col">Weight class</th>
                    <th scope="col">Record</th>
                    <th scope="col">Record holder</th>
                    <th scope="col">Team</th>
                    <th scope="col">Birth year</th>
                    <th scope="col">Date</th>
                    <th scope="col">Competition / venue</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRecords.map((record) => (
                    <tr key={`${record.id}-${record.lift}-${record.weightClass}`}>
                      <td><span className="philippine-record-lift-tag">{record.lift}</span></td>
                      <td>{record.weightClass} kg</td>
                      <td className="philippine-record-weight">{record.weightKg} kg</td>
                      <td className="philippine-record-holder">{record.holder}</td>
                      <td>{record.team || '—'}</td>
                      <td>{record.birthYear || '—'}</td>
                      <td>{record.date || '—'}</td>
                      <td>{record.venue || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <p className="philippine-records-note">Data is loaded from the Philippine federation's live Google Sheets. <a href="https://linktr.ee/powerlifting.ph" target="_blank" rel="noreferrer">View federation sources <span aria-hidden="true">↗</span></a></p>
      </section>
    </main>
  );
}
