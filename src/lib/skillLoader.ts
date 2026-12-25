import { readFileSync } from 'fs';
import path from 'path';

let cachedSkill: string | null = null;

export function loadInwardCoachSkill(): string {
  if (cachedSkill !== null) return cachedSkill;

  const skillRoot = path.join(process.cwd(), '.agents', 'skills', 'inward-coach');
  const files = [
    'SKILL.md',
    path.join('references', 'inquiry-lenses.md'),
    path.join('references', 'experiment-templates.md'),
  ];

  const loaded = files
    .map((rel) => {
      try {
        return readFileSync(path.join(skillRoot, rel), 'utf8');
      } catch {
        return '';
      }
    })
    .filter(Boolean);

  cachedSkill = loaded.join('\n\n---\n\n');
  return cachedSkill;
}
