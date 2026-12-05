import { athleteExerciseName, athleteLoadLabel, hasUsableExerciseName } from './prescriptions';
import type { AthleteProgram } from './types';

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);

export function createProgramSvg(program: AthleteProgram): string {
  const rows = program.weeks.flatMap((week) => [
    { heading: `${program.blocks.find((block) => block.id === week.block_id)?.name ? `${program.blocks.find((block) => block.id === week.block_id)!.name} · ` : ''}${week.name}${week.notes ? ` · ${week.notes}` : ''}` },
    ...week.days.flatMap((day) => [
      { heading: `${day.name}${day.notes ? ` · ${day.notes}` : ''}` },
      ...day.exercises.filter(hasUsableExerciseName).map((row) => ({
        exercise: athleteExerciseName(row),
        prescription: `${row.set_type || '—'}  ·  ${row.sets ?? '—'} sets  ·  ${row.reps || '—'} reps  ·  RPE ${row.rpe ?? '—'}  ·  ${athleteLoadLabel(row, program.program.unit)}`,
        note: row.notes_coach || '',
      })),
    ]),
  ]);
  const height = 150 + rows.reduce((sum, row) => sum + ('heading' in row ? 46 : 54), 0);
  const rowHeight = 38;
  let y = 135;
  const content = rows.map((row) => {
    if ('heading' in row) {
      y += 46;
      return `<text x="48" y="${y}" fill="#f4c542" font-size="20" font-weight="700">${escapeXml(row.heading)}</text>`;
    }
    y += 54;
    return `<text x="48" y="${y}" fill="#fffdf5" font-size="15" font-weight="700">${escapeXml(row.exercise)}</text><text x="48" y="${y + 20}" fill="#b8b2a4" font-size="12">${escapeXml(row.prescription)}</text>${row.note ? `<text x="48" y="${y + 38}" fill="#a79f8d" font-size="11">Coach note: ${escapeXml(row.note)}</text>` : ''}<line x1="48" y1="${y + rowHeight}" x2="1152" y2="${y + rowHeight}" stroke="#302c24"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}" viewBox="0 0 1200 ${height}"><rect width="100%" height="100%" fill="#100f0c"/><text x="48" y="48" fill="#f4c542" font-size="12" font-family="Arial" font-weight="700" letter-spacing="2">TOPSET · TRAINING PROGRAM</text><text x="48" y="92" fill="#fffdf5" font-size="32" font-family="Arial" font-weight="700">${escapeXml(program.program.name)}</text>${program.program.description ? `<text x="48" y="116" fill="#b8b2a4" font-size="14" font-family="Arial">${escapeXml(program.program.description)}</text>` : ''}<g font-family="Arial">${content}</g></svg>`;
}

export async function createProgramPng(program: AthleteProgram): Promise<Blob> {
  const svg = new Blob([createProgramSvg(program)], { type: 'image/svg+xml;charset=utf-8' });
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
