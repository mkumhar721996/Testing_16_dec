import React from 'react';
import * as api from '../src/adherence/api';
import { dayOffset } from '../src/adherence/dates';
import { DosesScreen } from '../src/adherence/DosesScreen';
import { findButtons, hasButton, press, renderScreen, text } from './helpers';

jest.mock('../src/adherence/api');

const today = dayOffset(0);
const yesterday = dayOffset(-1);

function dose(over: Partial<api.Dose>): api.Dose {
  return {
    id: `m1:${today}:08:00`,
    medicationId: 'm1',
    name: 'Metformin',
    strength: '500 mg',
    scheduledDate: today,
    scheduledTime: '08:00',
    mark: null,
    markable: true,
    ...over,
  };
}

function serve(store: api.Dose[]) {
  jest
    .mocked(api.getDoses)
    .mockImplementation(async (date: string) =>
      store.filter((d) => d.scheduledDate === date).map((d) => ({ ...d })),
    );
  jest.mocked(api.markDose).mockImplementation(async (id, mark) => {
    store.find((x) => x.id === id)!.mark = mark;
  });
}

const noop = () => {};

describe('mobile DosesScreen', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows Mark taken and Mark missed for a scheduled dose and marks it (AC1, AC8)', async () => {
    serve([dose({})]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    expect(text(r)).toContain('Mark taken');
    expect(text(r)).toContain('Mark missed');
    await press(r, 'Mark taken');
    expect(api.markDose).toHaveBeenCalledWith(`m1:${today}:08:00`, 'taken');
    expect(text(r)).toContain('Taken');
    expect(findButtons(r, 'Marked taken')).not.toHaveLength(0);
  });

  it('marks a dose missed (AC2)', async () => {
    serve([dose({})]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    await press(r, 'Mark missed');
    expect(text(r)).toContain('Marked missed');
  });

  it('leaves the sibling dose unmarked (AC3)', async () => {
    serve([dose({}), dose({ id: `m1:${today}:19:00`, scheduledTime: '19:00' })]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    await press(r, 'Mark taken', 0);
    expect(findButtons(r, 'Mark taken')).toHaveLength(1);
    expect(findButtons(r, 'Marked taken')).toHaveLength(1);
  });

  it('changes a taken mark to missed (AC9)', async () => {
    serve([dose({ mark: 'taken' })]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    await press(r, 'Change to missed');
    expect(api.markDose).toHaveBeenCalledWith(`m1:${today}:08:00`, 'missed');
    expect(findButtons(r, 'Marked missed')).not.toHaveLength(0);
  });

  it('shows no dose to mark for an empty list (AC5)', async () => {
    serve([]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    expect(text(r)).toContain('No doses to mark');
    expect(hasButton(r, /mark (taken|missed)/i)).toBe(false);
  });

  it('locks a dose whose day has passed and sends no request (AC10)', async () => {
    serve([dose({ id: `m1:${yesterday}:08:00`, scheduledDate: yesterday, markable: false })]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    const [button] = findButtons(r, 'Mark taken');
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await press(r, 'Mark taken');
    expect(api.markDose).not.toHaveBeenCalled();
    expect(text(r)).toContain("Can't mark this dose: its day has passed.");
    expect(text(r)).toContain('Unmarked');
  });

  it('has no add, remove or edit control', async () => {
    serve([dose({})]);
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    expect(hasButton(r, /add|remove|edit|delete/i)).toBe(false);
  });

  it('shows an error with a retry', async () => {
    jest.mocked(api.getDoses).mockRejectedValue(new Error('down'));
    const r = await renderScreen(<DosesScreen onNavigate={noop} />);
    expect(text(r)).toContain("Couldn't load your doses.");
    serve([dose({})]);
    await press(r, 'Retry');
    expect(text(r)).toContain('Mark taken');
  });
});
