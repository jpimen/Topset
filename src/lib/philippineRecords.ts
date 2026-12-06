export type PhilippineRecordSourceId = 'classic' | 'equipped';
export type PhilippineRecordGenderId = 'men' | 'women' | 'boys' | 'girls' | 'all';

export interface PhilippineRecordSource {
  id: PhilippineRecordSourceId;
  label: string;
  title: string;
  sourceUrl: string;
  csvUrl: string;
}

export interface PhilippineRecordDivision {
  id: string;
  label: string;
  sheets: Partial<Record<PhilippineRecordSourceId, Partial<Record<PhilippineRecordGenderId, string>>>>;
}

export interface PhilippineRecordEntry {
  id: number;
  lift: string;
  weightClass: string;
  holder: string;
  team: string;
  birthYear: string;
  weightKg: number;
  date: string;
  venue: string;
}

export const PHILIPPINE_RECORD_SOURCES: readonly PhilippineRecordSource[] = [
  {
    id: 'classic',
    label: 'National / Classic / Raw',
    title: 'Philippine Classic / Raw National Records',
    sourceUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS4JeBSzpYmQs_0DbwAl4_GxRuaJH5PtFIJfi0495yLij-KrwDQ8T7rI1Ioiuh2_NMniiAF9oCuvn-Q/pubhtml',
    csvUrl: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vS4JeBSzpYmQs_0DbwAl4_GxRuaJH5PtFIJfi0495yLij-KrwDQ8T7rI1Ioiuh2_NMniiAF9oCuvn-Q/pub?output=csv&gid=',
  },
  {
    id: 'equipped',
    label: 'National / Equipped',
    title: 'Equipped Philippine National Powerlifting Records',
    sourceUrl: 'https://docs.google.com/spreadsheets/d/1KSAvpXKVJYWfPfSJCo8X3cgj1GHrYFLEtWSTTftGC6w/edit',
    csvUrl: 'https://docs.google.com/spreadsheets/d/1KSAvpXKVJYWfPfSJCo8X3cgj1GHrYFLEtWSTTftGC6w/export?format=csv&gid=',
  },
] as const;

const pairedGenderDivisions = [
  { id: 'high-school', label: 'High School', classic: { women: '611350165', men: '1627891034' }, equipped: { women: '1795890287', men: '1353308491' } },
  { id: 'college', label: 'College', classic: { women: '328715554', men: '1666921488' }, equipped: { women: '706126526', men: '2127590932' } },
  { id: 'sub-junior', label: 'Sub-Junior', classic: { women: '956687203', men: '1399004078' }, equipped: { women: '235106252', men: '1094302933' } },
  { id: 'junior', label: 'Junior', classic: { women: '1997247131', men: '1267231825' }, equipped: { women: '1643649996', men: '803898197' } },
  { id: 'novice', label: 'Novice', classic: { women: '1212624755', men: '1547865314' }, equipped: { women: '5663405', men: '1812177809' } },
  { id: 'open', label: 'Open', classic: { women: '2086559126', men: '766057938' }, equipped: { women: '588725600', men: '1755370293' } },
  { id: 'masters-1', label: 'Master I', classic: { women: '1427110172', men: '715181860' }, equipped: { women: '923287415', men: '174801758' } },
  { id: 'masters-2', label: 'Master II', classic: { women: '1460269758', men: '1633793004' }, equipped: { women: '534641507', men: '107022779' } },
  { id: 'masters-3', label: 'Master III', classic: { women: '188377833', men: '1768641426' }, equipped: { women: '1702416101', men: '23675464' } },
  { id: 'masters-4', label: 'Master IV', classic: { women: '1577657337', men: '903288025' }, equipped: { women: '1139487914', men: '595534671' } },
] as const;

export const PHILIPPINE_RECORD_DIVISIONS: readonly PhilippineRecordDivision[] = [
  {
    id: 'developmental',
    label: 'Developmental',
    sheets: {
      classic: { girls: '296089497', boys: '532281181' },
      equipped: { girls: '771136075', boys: '1734294456' },
    },
  },
  ...pairedGenderDivisions.map(({ id, label, classic, equipped }) => ({
    id,
    label,
    sheets: { classic, equipped },
  })),
  {
    id: 'special-athletes',
    label: 'Special Athletes',
    sheets: { equipped: { women: '1790745962', men: '1716614459' } },
  },
  {
    id: 'differently-abled',
    label: 'Differently-Abled',
    sheets: { equipped: { all: '536154418' } },
  },
];

const GENDER_LABELS: Record<PhilippineRecordGenderId, string> = {
  men: 'Men',
  women: 'Women',
  boys: 'Boys',
  girls: 'Girls',
  all: 'Men and Women',
};

export function getPhilippineRecordGenderLabel(gender: PhilippineRecordGenderId): string {
  return GENDER_LABELS[gender];
}

export function parsePhilippineRecordSheet(csv: string): PhilippineRecordEntry[] {
  const rows = parseCsv(csv.replace(/^\uFEFF/, ''));
  const records: PhilippineRecordEntry[] = [];
  let activeLift = '';

  for (const row of rows) {
    const first = row[0]?.trim() ?? '';
    const lift = normalizeLift(first);
    if (lift && row.slice(1).every((cell) => cell.trim() === '')) {
      activeLift = lift;
      continue;
    }

    if (!activeLift || row.length < 5) continue;
    const weightClass = first;
    const holder = row[1]?.trim() ?? '';
    const weightKg = Number.parseFloat(row[4]?.replace(/,/g, '') ?? '');
    if (!weightClass || !holder || !Number.isFinite(weightKg) || weightKg <= 0) continue;

    records.push({
      id: records.length,
      lift: activeLift,
      weightClass,
      holder,
      team: row[2]?.trim() ?? '',
      birthYear: row[3]?.trim() ?? '',
      weightKg,
      date: row[5]?.trim() ?? '',
      venue: row.slice(6).map((cell) => cell.trim()).filter(Boolean).join(' '),
    });
  }

  return records;
}

function normalizeLift(value: string): string {
  const normalized = value.trim().toUpperCase().replace(/\s+/g, ' ');
  if (normalized === 'SQUAT') return 'Squat';
  if (normalized === 'BENCH' || normalized === 'BENCH PRESS') return 'Bench Press';
  if (normalized === 'DEADLIFT') return 'Deadlift';
  if (normalized === 'TOTAL') return 'Total';
  return '';
}

function parseCsv(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    if (quoted) {
      if (character === '"' && csv[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && csv[index + 1] === '\n') index += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}
