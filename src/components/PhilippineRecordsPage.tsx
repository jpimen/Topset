import { useState } from 'react';

const RECORD_SOURCES = [
  {
    id: 'classic',
    label: 'National / Classic / Raw',
    title: 'Philippine Classic / Raw National Records',
    sourceUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS4JeBSzpYmQs_0DbwAl4_GxRuaJH5PtFIJfi0495yLij-KrwDQ8T7rI1Ioiuh2_NMniiAF9oCuvn-Q/pubhtml',
    embedUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS4JeBSzpYmQs_0DbwAl4_GxRuaJH5PtFIJfi0495yLij-KrwDQ8T7rI1Ioiuh2_NMniiAF9oCuvn-Q/pubhtml?widget=true&headers=false',
  },
  {
    id: 'equipped',
    label: 'National / Equipped',
    title: 'Equipped Philippine National Powerlifting Records',
    sourceUrl: 'https://docs.google.com/spreadsheets/d/1KSAvpXKVJYWfPfSJCo8X3cgj1GHrYFLEtWSTTftGC6w/edit',
    embedUrl: 'https://docs.google.com/spreadsheets/d/1KSAvpXKVJYWfPfSJCo8X3cgj1GHrYFLEtWSTTftGC6w/preview',
  },
] as const;

export function PhilippineRecordsPage() {
  const [activeId, setActiveId] = useState<(typeof RECORD_SOURCES)[number]['id']>('classic');
  const [refreshCount, setRefreshCount] = useState(0);
  const activeSource = RECORD_SOURCES.find(({ id }) => id === activeId) ?? RECORD_SOURCES[0];

  return (
    <main className="philippine-records-page">
      <section className="philippine-records-panel" aria-labelledby="philippine-records-title">
        <header className="philippine-records-heading">
          <div>
            <p className="eyebrow">OFFICIAL FEDERATION SOURCES</p>
            <h1 id="philippine-records-title">Powerlifting records</h1>
            <p>Philippine national records published by the Philippine powerlifting federation. Refresh to reload the selected source; dates below are those reported by each spreadsheet.</p>
          </div>
          <button className="button button-secondary" type="button" onClick={() => setRefreshCount((count) => count + 1)}>Refresh records</button>
        </header>

        <nav className="philippine-record-tabs" aria-label="Philippine record categories">
          {RECORD_SOURCES.map((source) => (
            <button key={source.id} type="button" aria-pressed={activeSource.id === source.id} onClick={() => setActiveId(source.id)}>
              {source.label}
            </button>
          ))}
        </nav>

        <article className="philippine-record-source" aria-live="polite">
          <div className="philippine-record-source-heading">
            <div>
              <h2>{activeSource.title}</h2>
              <p>Official Philippine national powerlifting record spreadsheet.</p>
              <p className="philippine-record-update">Last updated: July 13, 2026 (as reported by the spreadsheet)</p>
            </div>
            <a href={activeSource.sourceUrl} target="_blank" rel="noreferrer">Open source</a>
          </div>
          <iframe
            key={`${activeSource.id}-${refreshCount}`}
            className="philippine-record-frame"
            src={activeSource.embedUrl}
            title={activeSource.title}
            loading="lazy"
          />
        </article>
        <p className="philippine-records-note">Published by the Philippine federation. <a href="https://linktr.ee/powerlifting.ph" target="_blank" rel="noreferrer">View federation sources</a></p>
      </section>
    </main>
  );
}
