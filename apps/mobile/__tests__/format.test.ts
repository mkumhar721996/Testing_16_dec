import { allergiesToText, formatDate, parseAllergies } from '../src/record/format';

describe('format', () => {
  it('formats an ISO date without timezone drift', () => {
    expect(formatDate('1984-03-17')).toBe('17 Mar 1984');
  });

  it('round-trips allergies through the text form', () => {
    const list = [{ name: 'Latex', reaction: 'Contact rash', severity: 'moderate' as const }];
    expect(parseAllergies(allergiesToText(list))).toEqual({ ok: true, list });
  });

  it('reports the first line that does not follow the format', () => {
    expect(parseAllergies('Pollen')).toEqual({ ok: false, line: 'Pollen' });
  });
});
