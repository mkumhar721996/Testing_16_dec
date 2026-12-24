import React from 'react';
import * as api from '../src/adherence/api';
import { MedicationsScreen } from '../src/adherence/MedicationsScreen';
import { hasButton, renderScreen, text } from './helpers';

jest.mock('../src/adherence/api');

describe('mobile MedicationsScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('lists the medications read-only (AC4)', async () => {
    jest.mocked(api.getMedications).mockResolvedValue([
      { id: 'm1', name: 'Metformin', strength: '500 mg', times: ['08:00', '19:00'], prescribedOn: '2024-03-12' },
    ]);
    const r = await renderScreen(<MedicationsScreen onNavigate={() => {}} />);
    expect(text(r)).toContain('Metformin');
    expect(text(r)).toContain('08:00 and 19:00');
    expect(text(r)).toContain('contact your care team');
    expect(hasButton(r, /add|remove|edit|delete/i)).toBe(false);
  });

  it('shows the empty state (AC4, AC5)', async () => {
    jest.mocked(api.getMedications).mockResolvedValue([]);
    const r = await renderScreen(<MedicationsScreen onNavigate={() => {}} />);
    expect(text(r)).toContain('No medications on your list');
    expect(hasButton(r, /add|remove|edit|delete/i)).toBe(false);
  });
});
