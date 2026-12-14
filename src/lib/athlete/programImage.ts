import html2canvas from 'html2canvas';
import { athleteExerciseName, athleteLoadLabel, hasUsableExerciseName } from './prescriptions';
import type { AthleteProgram } from './types';

const columns = ['Exercise', 'Set type', 'Sets', 'Reps', 'RPE', 'Load', 'Coach notes', 'Workout log'];

function textElement<K extends keyof HTMLElementTagNameMap>(tag: K, value: string, className = ''): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.textContent = value;
  if (className) element.className = className;
  return element;
}

function buildExport(program: AthleteProgram): HTMLElement {
  const root = document.createElement('article');
  root.className = 'program-export';
  root.style.cssText = 'box-sizing:border-box;width:1600px;padding:52px 58px 64px;color:#f5f1e8;background:#100f0c;font-family:Arial,sans-serif;';

  const brand = textElement('p', 'TOPSET  /  ATHLETE PROGRAM', 'export-brand');
  brand.style.cssText = 'margin:0 0 16px;color:#f4c542;font-size:14px;font-weight:700;letter-spacing:3px;';
  root.append(brand);

  const title = textElement('h1', program.program.name || 'Training program');
  title.style.cssText = 'margin:0;color:#fffdf5;font-size:42px;line-height:1.15;';
  root.append(title);
  if (program.program.description) {
    const description = textElement('p', program.program.description);
    description.style.cssText = 'margin:14px 0 0;color:#b8b2a4;font-size:17px;line-height:1.55;';
    root.append(description);
  }

  const meta = textElement('p', `${program.program.unit.toUpperCase()}  ·  ${program.weeks.length} ${program.weeks.length === 1 ? 'WEEK' : 'WEEKS'}`);
  meta.style.cssText = 'margin:20px 0 34px;color:#aaa394;font-size:12px;font-weight:700;letter-spacing:1.5px;';
  root.append(meta);

  const blocks = program.blocks ?? [];
  for (const [weekIndex, week] of program.weeks.entries()) {
    const block = blocks.find((item) => item.id === week.block_id);
    const section = document.createElement('section');
    section.style.cssText = 'margin:0 0 32px;padding:24px;background:#171510;border:1px solid #302c24;border-radius:16px;';
    const heading = textElement('h2', [block?.name, week.name].filter(Boolean).join('  /  ') || `Week ${weekIndex + 1}`);
    heading.style.cssText = 'margin:0 0 6px;color:#f4c542;font-size:25px;line-height:1.3;';
    section.append(heading);
    if (week.notes || block?.notes) {
      const note = textElement('p', [block?.notes, week.notes].filter(Boolean).join('  ·  '));
      note.style.cssText = 'margin:0 0 20px;color:#b8b2a4;font-size:14px;line-height:1.5;';
      section.append(note);
    } else {
      heading.style.marginBottom = '20px';
    }

    for (const day of week.days) {
      const dayTitle = textElement('h3', day.name);
      dayTitle.style.cssText = 'margin:22px 0 8px;color:#fffdf5;font-size:17px;';
      section.append(dayTitle);
      if (day.notes) {
        const dayNote = textElement('p', day.notes);
        dayNote.style.cssText = 'margin:-2px 0 10px;color:#b8b2a4;font-size:13px;line-height:1.5;';
        section.append(dayNote);
      }

      const table = document.createElement('table');
      table.style.cssText = 'width:100%;border-collapse:collapse;table-layout:fixed;font-size:13px;';
      const widths = ['22%', '12%', '7%', '8%', '7%', '13%', '19%', '12%'];
      const colgroup = document.createElement('colgroup');
      widths.forEach((width) => { const col = document.createElement('col'); col.style.width = width; colgroup.append(col); });
      table.append(colgroup);
      const thead = document.createElement('thead');
      const headerRow = document.createElement('tr');
      for (const label of columns) {
        const th = textElement('th', label);
        th.scope = 'col';
        th.style.cssText = 'padding:12px 10px;text-align:left;color:#aaa394;background:#211e16;border-bottom:1px solid #403a2d;font-size:10px;letter-spacing:.7px;text-transform:uppercase;';
        headerRow.append(th);
      }
      thead.append(headerRow);
      table.append(thead);

      const tbody = document.createElement('tbody');
      const exercises = day.exercises.filter(hasUsableExerciseName);
      if (exercises.length === 0) {
        const emptyRow = document.createElement('tr');
        const emptyCell = textElement('td', 'No exercises in this day.');
        emptyCell.colSpan = columns.length;
        emptyCell.style.cssText = 'padding:16px 10px;color:#aaa394;border-bottom:1px solid #302c24;';
        emptyRow.append(emptyCell);
        tbody.append(emptyRow);
      }
      for (const exercise of exercises) {
        const row = document.createElement('tr');
        const values = [
          athleteExerciseName(exercise), exercise.set_type || '—', exercise.sets === null ? '—' : String(exercise.sets),
          exercise.reps || '—', exercise.rpe === null ? '—' : String(exercise.rpe), athleteLoadLabel(exercise, program.program.unit),
          exercise.notes_coach || '—', '—',
        ];
        values.forEach((value, index) => {
          const cell = index === 0 ? textElement('th', value) : textElement('td', value);
          if (index === 0) (cell as HTMLTableCellElement).scope = 'row';
          cell.style.cssText = `padding:13px 10px;text-align:left;vertical-align:top;color:${index === 0 ? '#fffdf5' : '#d0c9bb'};font-weight:${index === 0 ? '700' : '400'};line-height:1.5;border-bottom:1px solid #302c24;overflow-wrap:anywhere;`;
          row.append(cell);
        });
        tbody.append(row);
      }
      table.append(tbody);
      section.append(table);
    }
    root.append(section);
  }
  return root;
}

export async function createProgramPng(program: AthleteProgram): Promise<Blob> {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;left:-20000px;top:0;z-index:-1;overflow:visible;pointer-events:none;';
  const content = buildExport(program);
  host.append(content);
  document.body.append(host);
  try {
    const canvas = await html2canvas(content, { backgroundColor: '#100f0c', scale: 2, windowWidth: 1720, scrollX: 0, scrollY: 0 });
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((image) => image ? resolve(image) : reject(new Error('Could not create the full program image.')), 'image/png'));
  } finally {
    host.remove();
  }
}
