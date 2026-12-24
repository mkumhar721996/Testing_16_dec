import React from 'react';
import * as api from '../src/adherence/api';
import { HistoryScreen } from '../src/adherence/HistoryScreen';
import { press, renderScreen, text } from './helpers';

jest.mock('../src/adherence/api');

const entry = (over: Partial<api.HistoryEntry>): api.HistoryEntry => ({
  doseId: 'x',
  scheduledDate: '2026-12-24',
  scheduledTime: '08:30',
  medicationName: 'Lisinopril',
  strength: '10 mg',
  mark: 'taken',
  ...over,
});

describe('mobile HistoryScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows rows as Taken or Missed and filters in place (AC6)', async () => {
    jest.mocked(api.getHistory).mockResolvedValue([
      entry({ doseId: 'a' }),
      entry({ doseId: 'b', mark: 'missed', medicationName: 'Metformin' }),
    ]);
    const r = await renderScreen(<HistoryScreen onNavigate={() => {}} />);
    expect(text(r)).toContain('Lisinopril 10 mg');
    expect(text(r)).toContain('Metformin 10 mg');
    await press(r, 'Missed');
    expect(text(r)).not.toContain('Lisinopril');
    expect(text(r)).toContain('Metformin');
  });

  it('shows the empty state (AC6)', async () => {
    jest.mocked(api.getHistory).mockResolvedValue([]);
    const r = await renderScreen(<HistoryScreen onNavigate={() => {}} />);
    expect(text(r)).toContain('No marked doses yet');
  });

  it('shows a record dated 29 years back (AC11)', async () => {
    jest.mocked(api.getHistory).mockResolvedValue([
      entry({ scheduledDate: '1997-12-24', medicationName: 'Enalapril', strength: '5 mg' }),
    ]);
    const r = await renderScreen(<HistoryScreen onNavigate={() => {}} />);
    expect(text(r)).toContain('Enalapril 5 mg');
    expect(text(r)).toContain('24 Dec 1997');
  });
});
