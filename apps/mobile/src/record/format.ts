import { Allergy, Severity } from './api';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number) => String(n).padStart(2, '0');

/** "17 Mar 1984" from an ISO date; no Intl, which Hermes may lack. */
export const formatDate = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

export const formatDateTime = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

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
