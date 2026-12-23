import { generateSlots } from './slots';

describe('generateSlots', () => {
  it('returns 30-minute slots for 09:00 to 10:00', () => {
    expect(generateSlots([{ startTime: '09:00', endTime: '10:00' }])).toEqual(['09:00', '09:30']);
  });

  it('keeps the whole slot inside the interval', () => {
    expect(generateSlots([{ startTime: '09:00', endTime: '09:45' }])).toEqual(['09:00']);
  });

  it('returns nothing without intervals', () => {
    expect(generateSlots([])).toEqual([]);
  });
});
