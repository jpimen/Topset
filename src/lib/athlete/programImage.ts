import { athleteExerciseName, athleteLoadLabel, hasUsableExerciseName } from './prescriptions';
import type { AthleteProgram } from './types';

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
const wrap = (value: string, maxChars: number) => {
  const words = value.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (line && `${line} ${word}`.length > maxChars) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
};
const textLines = (value: string, x: number, y: number, maxChars: number, fontSize: number, fill: string, weight = '400', lineHeight = fontSize * 1.45) =>
  wrap(value, maxChars).map((line, index) => `<text x="${x}" y="${y + index * lineHeight}" fill="${fill}" font-size="${fontSize}" font-weight="${weight}">${escapeXml(line)}</text>`).join('');

type ExportRow =
  | { kind: 'week'; title: string; notes: string }
  | { kind: 'day'; title: string; notes: string }
  | { kind: 'exercise'; name: string; setType: string; sets: string; reps: string; rpe: string; load: string; notes: string };

function getRows(program: AthleteProgram): ExportRow[] {
  return program.weeks.flatMap((week) => {
    const block = program.blocks.find((item) => item.id === week.block_id);
    return [
      { kind: 'week' as const, title: [block?.name, week.name].filter(Boolean).join(' · '), notes: week.notes || '' },
      ...week.days.flatMap((day) => [
        { kind: 'day' as const, title: day.name, notes: day.notes || '' },
        ...day.exercises.filter(hasUsableExerciseName).map((exercise) => ({
          kind: 'exercise' as const,
          name: athleteExerciseName(exercise),
          setType: exercise.set_type || '—',
          sets: exercise.sets === null ? '—' : String(exercise.sets),
          reps: exercise.reps || '—',
          rpe: exercise.rpe === null ? '—' : String(exercise.rpe),
          load: athleteLoadLabel(exercise, program.program.unit),
          notes: exercise.notes_coach || '',
        })),
      ]),
    ];
  });
}

export function createProgramSvg(program: AthleteProgram, mobile = false): string {
  const width = mobile ? 760 : 1800;
  const pad = mobile ? 32 : 52;
  const contentWidth = width - pad * 2;
  const rows = getRows(program);
  const elements: string[] = [];
  const description = program.program.description || '';
  const titleLines = wrap(program.program.name || 'Training program', mobile ? 38 : 64);
  const titleY = mobile ? 94 : 106;
  const titleLineHeight = mobile ? 40 : 48;
  const descriptionLines = description ? wrap(description, mobile ? 70 : 130) : [];
  const headerHeight = titleY + titleLines.length * titleLineHeight + (description ? 8 + descriptionLines.length * 22 : 0) + 32;
  let y = headerHeight + 20;

  if (mobile) {
    for (const row of rows) {
      if (row.kind === 'week' || row.kind === 'day') {
        const titleLines = wrap(row.title, 56);
        y += row.kind === 'week' ? 24 : 18;
        elements.push(textLines(row.title, pad, y, 56, row.kind === 'week' ? 24 : 20, row.kind === 'week' ? '#f4c542' : '#e2b33a', '700', 30));
        y += titleLines.length * 30 + 10;
        if (row.notes) {
          const lines = wrap(row.notes, 66);
          elements.push(textLines(row.notes, pad, y, 66, 15, '#b8b2a4', '400', 22));
          y += lines.length * 22 + 8;
        }
        continue;
      }
      const values = [
        ['Set type', row.setType], ['Sets', row.sets], ['Reps', row.reps],
        ['RPE', row.rpe], ['Load', row.load],
      ];
      const nameLines = wrap(row.name, 58);
      const noteLines = row.notes ? wrap(`Coach notes: ${row.notes}`, 66) : [];
      const cardHeight = 25 + nameLines.length * 27 + values.length * 25 + noteLines.length * 21 + 20;
      elements.push(`<rect x="${pad}" y="${y}" width="${contentWidth}" height="${cardHeight}" rx="12" fill="#171510" stroke="#302c24"/>`);
      let cardY = y + 29;
      elements.push(textLines(row.name, pad + 18, cardY, 58, 18, '#fffdf5', '700', 27));
      cardY += nameLines.length * 27 + 9;
      for (const [label, value] of values) {
        elements.push(`<text x="${pad + 18}" y="${cardY}" fill="#928b7d" font-size="14">${label.toUpperCase()}</text>`);
        elements.push(textLines(value, pad + 170, cardY, 48, 15, '#e0d9ca', '400', 21));
        cardY += 25;
      }
      if (row.notes) {
        elements.push(textLines(`Coach notes: ${row.notes}`, pad + 18, cardY + 2, 66, 14, '#b8b2a4', '400', 20));
      }
      y += cardHeight + 12;
    }
  } else {
    const columns = [
      { label: 'Exercise', width: 0.22 }, { label: 'Set type', width: 0.12 },
      { label: 'Sets', width: 0.07 }, { label: 'Reps', width: 0.08 },
      { label: 'RPE', width: 0.07 }, { label: 'Load', width: 0.12 },
      { label: 'Coach notes', width: 0.32 },
    ];
    const xs = columns.map((_, index) => pad + contentWidth * columns.slice(0, index).reduce((sum, column) => sum + column.width, 0));
    const widths = columns.map((column) => contentWidth * column.width);
    elements.push(`<rect x="${pad}" y="${y}" width="${contentWidth}" height="44" fill="#1c1a15"/>`);
    elements.push(columns.map((column, index) => textLines(column.label.toUpperCase(), xs[index] + 10, y + 28, Math.floor(widths[index] / 8), 12, '#b8b2a4', '700', 16)).join(''));
    y += 44;
    for (const row of rows) {
      if (row.kind === 'week' || row.kind === 'day') {
        const titleLines = wrap(row.title, 120);
        const noteLines = row.notes ? wrap(row.notes, 150) : [];
        const rowHeight = 24 + Math.max(titleLines.length, noteLines.length) * 22;
        elements.push(`<rect x="${pad}" y="${y}" width="${contentWidth}" height="${rowHeight}" fill="${row.kind === 'week' ? '#211e16' : '#191712'}"/>`);
        elements.push(textLines(row.title, pad + 12, y + 28, 120, row.kind === 'week' ? 17 : 15, row.kind === 'week' ? '#f4c542' : '#eee8db', '700', 22));
        if (row.notes) elements.push(textLines(row.notes, pad + contentWidth * 0.43, y + 28, 150, 13, '#b8b2a4', '400', 19));
        y += rowHeight;
        continue;
      }
      const values = [row.name, row.setType, row.sets, row.reps, row.rpe, row.load, row.notes || '—'];
      const lineCounts = values.map((value, index) => wrap(value, Math.max(8, Math.floor((widths[index] - 20) / 8))).length);
      const rowHeight = Math.max(56, Math.max(...lineCounts) * 20 + 24);
      elements.push(`<rect x="${pad}" y="${y}" width="${contentWidth}" height="${rowHeight}" fill="#100f0c"/>`);
      values.forEach((value, index) => elements.push(textLines(value, xs[index] + 10, y + 25, Math.max(8, Math.floor((widths[index] - 20) / 8)), 14, index === 0 ? '#fffdf5' : '#c8c0b0', index === 0 ? '700' : '400', 20)));
      elements.push(`<line x1="${pad}" y1="${y + rowHeight}" x2="${width - pad}" y2="${y + rowHeight}" stroke="#302c24"/>`);
      y += rowHeight;
    }
  }

  const titleMarkup = textLines(program.program.name || 'Training program', pad, titleY, mobile ? 38 : 64, mobile ? 34 : 42, '#fffdf5', '700', titleLineHeight);
  const descriptionMarkup = description ? textLines(description, pad, titleY + titleLines.length * titleLineHeight + 8, mobile ? 70 : 130, mobile ? 15 : 16, '#b8b2a4', '400', 22) : '';
  const header = `<text x="${pad}" y="40" fill="#f4c542" font-size="13" font-family="Arial" font-weight="700" letter-spacing="2">TOPSET · TRAINING PROGRAM</text>${titleMarkup}${descriptionMarkup}`;
  const height = y + 40;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#100f0c"/><g font-family="Arial">${header}${elements.join('')}</g></svg>`;
}

export async function createProgramPng(program: AthleteProgram, mobile = false): Promise<Blob> {
  const svg = new Blob([createProgramSvg(program, mobile)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image export is unavailable in this browser.');
    context.drawImage(image, 0, 0);
    return await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Could not create the program image.')), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
