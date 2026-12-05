import { athleteExerciseName, athleteLoadLabel, hasUsableExerciseName } from './prescriptions';
import type { AthleteProgram } from './types';

const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);

export function createProgramSvg(program: AthleteProgram, mobile = false): string {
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
  const width = mobile ? 720 : 1600;
  const pad = mobile ? 32 : 56;
  const contentWidth = width - pad * 2;
  const height = 170 + rows.reduce((sum, row) => sum + ('heading' in row ? (mobile ? 52 : 56) : (mobile ? 92 : 76)), 0);
  let y = mobile ? 158 : 155;
  const content = rows.map((row) => {
    if ('heading' in row) {
      y += mobile ? 52 : 56;
      return `<text x="${pad}" y="${y}" fill="#f4c542" font-size="${mobile ? 23 : 25}" font-weight="700">${escapeXml(row.heading)}</text>`;
    }
    y += mobile ? 92 : 76;
    const prescription = mobile
      ? `<text x="${pad}" y="${y + 24}" fill="#b8b2a4" font-size="16">${escapeXml(row.prescription)}</text>`
      : `<text x="${pad + contentWidth * 0.42}" y="${y}" fill="#b8b2a4" font-size="16">${escapeXml(row.prescription)}</text>`;
    const note = row.note ? `<text x="${pad}" y="${y + (mobile ? 50 : 24)}" fill="#a79f8d" font-size="${mobile ? 14 : 13}">Coach note: ${escapeXml(row.note)}</text>` : '';
    return `<text x="${pad}" y="${y}" fill="#fffdf5" font-size="${mobile ? 19 : 17}" font-weight="700">${escapeXml(row.exercise)}</text>${prescription}${note}<line x1="${pad}" y1="${y + (mobile ? 66 : 38)}" x2="${width - pad}" y2="${y + (mobile ? 66 : 38)}" stroke="#302c24"/>`;
  }).join('');
  const titleY = mobile ? 94 : 100;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#100f0c"/><text x="${pad}" y="42" fill="#f4c542" font-size="${mobile ? 13 : 14}" font-family="Arial" font-weight="700" letter-spacing="2">TOPSET · TRAINING PROGRAM · ${mobile ? 'PHONE EDITION' : 'DESKTOP EDITION'}</text><text x="${pad}" y="${titleY}" fill="#fffdf5" font-size="${mobile ? 35 : 42}" font-family="Arial" font-weight="700">${escapeXml(program.program.name)}</text>${program.program.description ? `<text x="${pad}" y="${titleY + 28}" fill="#b8b2a4" font-size="${mobile ? 16 : 18}" font-family="Arial">${escapeXml(program.program.description)}</text>` : ''}<g font-family="Arial">${content}</g></svg>`;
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
