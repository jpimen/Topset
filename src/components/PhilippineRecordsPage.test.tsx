// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhilippineRecordsPage } from './PhilippineRecordsPage';

const RECORD_SHEET = `"PHILIPPINE NATIONAL OPEN RAW POWERLIFTING RECORDS
MEN",,,,,,
,,,,,,
,,TEAM,BIRTH YR,KG,DATE,VENUE
SQUAT,,,,,,
53,Sample Lifter,Topset Barbell,1999,250,6/1/2026,Manila Open
BENCH PRESS,,,,,,
53,Sample Lifter,Topset Barbell,1999,150,6/1/2026,Manila Open
DEADLIFT,,,,,,
53,Sample Lifter,Topset Barbell,1999,300,6/1/2026,Manila Open
TOTAL,,,,,,
53,Sample Lifter,Topset Barbell,1999,700,6/1/2026,Manila Open`;

let host: HTMLDivElement;
let root: Root;
let fetchRecords: ReturnType<typeof vi.fn>;

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  fetchRecords = vi.fn(async () => ({ ok: true, text: async () => RECORD_SHEET }));
  vi.stubGlobal('fetch', fetchRecords);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

describe('PhilippineRecordsPage', () => {
  it('renders federation records as a native table with division and lift controls', async () => {
    await act(async () => root.render(createElement(PhilippineRecordsPage)));
    expect(host.querySelector('h1')?.textContent).toBe('Powerlifting records');
    expect(host.querySelector('iframe')).toBeNull();
    expect(host.querySelector('.philippine-record-table')?.textContent).toContain('Sample Lifter');
    expect(host.querySelector('.philippine-record-table')?.textContent).toContain('250 kg');
    expect(host.querySelector('.philippine-record-division-tabs')?.textContent).toContain('Open');
    expect(host.querySelector('.philippine-record-lift-tabs')?.textContent).toContain('Bench Press');
    expect(fetchRecords).toHaveBeenCalledWith(expect.stringContaining('gid=766057938'), expect.any(Object));
  });

  it('switches to the equipped Philippine sheet and refreshes the selected table', async () => {
    await act(async () => root.render(createElement(PhilippineRecordsPage)));
    const equipped = [...host.querySelectorAll<HTMLButtonElement>('nav button')]
      .find((button) => button.textContent?.includes('Equipped'));
    await act(async () => { equipped?.click(); await Promise.resolve(); });
    expect(fetchRecords).toHaveBeenLastCalledWith(expect.stringContaining('gid=1755370293'), expect.any(Object));
    const previousRows = host.querySelector('.philippine-record-table tbody')?.innerHTML;
    const refresh = [...host.querySelectorAll<HTMLButtonElement>('button')]
      .find((button) => button.textContent?.trim() === 'Refresh records');
    await act(async () => { refresh?.click(); await Promise.resolve(); });
    expect(fetchRecords).toHaveBeenCalledTimes(3);
    expect(host.querySelector('.philippine-record-table tbody')?.innerHTML).toBe(previousRows);
  });
});