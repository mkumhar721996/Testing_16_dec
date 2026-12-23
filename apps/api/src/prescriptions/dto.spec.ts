import { parseCreatePrescription } from './dto';

describe('parseCreatePrescription', () => {
  it('rejects a blank medication or dose', () => {
    expect(() => parseCreatePrescription({ medication: ' ', dose: 'x', frequency: 'Once daily' })).toThrow(
      'Medication is required',
    );
    expect(() => parseCreatePrescription({ medication: 'x', dose: ' ', frequency: 'Once daily' })).toThrow(
      'Dose is required',
    );
  });

  it('rejects an unknown frequency', () => {
    expect(() => parseCreatePrescription({ medication: 'x', dose: 'y', frequency: 'Hourly' })).toThrow(
      'Frequency',
    );
  });

  it('trims fields and defaults acknowledgedInteractions to false', () => {
    expect(
      parseCreatePrescription({ medication: ' A ', dose: ' 5 mg ', frequency: 'As needed', instructions: ' ' }),
    ).toEqual({
      medication: 'A',
      dose: '5 mg',
      frequency: 'As needed',
      instructions: null,
      acknowledgedInteractions: false,
    });
  });
});
