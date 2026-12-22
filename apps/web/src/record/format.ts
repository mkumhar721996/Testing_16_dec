import type { Allergy, Severity } from './api';

export const formatDate = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

export const SEVERITY_LABEL: Record<Severity, string> = { mild: 'Mild', moderate: 'Moderate', severe: 'Severe' };

/** One allergy per line: "Name – reaction (severity)". */
export const allergiesToText = (list: Allergy[]) =>
  list.map((a) => `${a.name} – ${a.reaction} (${a.severity})`).join('\n');

/** Returns the parsed list, or the first line that does not follow the format. */
export function parseAllergies(text: string): { ok: true; list: Allergy[] } | { ok: false; line: string } {
  const list: Allergy[] = [];
  for (const line of text.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const m = /^(.+?) [–-] (.+) \((mild|moderate|severe)\)$/.exec(line);
    if (!m) return { ok: false, line };
    list.push({ name: m[1], reaction: m[2], severity: m[3] as Severity });
  }
  return { ok: true, list };
}
