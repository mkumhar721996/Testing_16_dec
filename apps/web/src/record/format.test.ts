import { describe, expect, it } from 'vitest';
import { allergiesToText, formatDate, parseAllergies } from './format';

describe('format', () => {
  it('formats an ISO date without timezone drift', () => {
    expect(formatDate('1984-03-17')).toBe('17 Mar 1984');
  });

  it('round-trips allergies through the text form', () => {
    const list = [
      { name: 'Penicillin', reaction: 'Hives', severity: 'severe' as const },
      { name: 'Latex', reaction: 'Contact rash', severity: 'moderate' as const },
    ];
    expect(parseAllergies(allergiesToText(list))).toEqual({ ok: true, list });
  });

  it('ignores blank lines and accepts an empty list', () => {
    expect(parseAllergies('\n  \n')).toEqual({ ok: true, list: [] });
  });

  it('reports the first line that does not follow the format', () => {
    expect(parseAllergies('Latex – Rash (mild)\nPollen')).toEqual({ ok: false, line: 'Pollen' });
    expect(parseAllergies('Latex – Rash (huge)')).toEqual({ ok: false, line: 'Latex – Rash (huge)' });
  });
});
