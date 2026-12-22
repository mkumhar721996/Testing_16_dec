import { BadRequestException } from '@nestjs/common';
import { parseNewPatient, parseSaveBody } from './dto';

describe('parseNewPatient', () => {
  const ok = { firstName: 'Marta', lastName: 'Okafor', dateOfBirth: '1984-03-17' };

  it('accepts a valid body with optional contact fields', () => {
    expect(parseNewPatient({ ...ok, phone: '1' }).phone).toBe('1');
  });

  it.each([
    ['not an object', null],
    ['blank first name', { ...ok, firstName: '  ' }],
    ['missing last name', { ...ok, lastName: undefined }],
    ['bad date shape', { ...ok, dateOfBirth: '17/03/1984' }],
    ['impossible date', { ...ok, dateOfBirth: '1984-13-45' }],
    ['non-text phone', { ...ok, phone: 5 }],
  ])('rejects %s', (_name, body) => {
    expect(() => parseNewPatient(body)).toThrow(BadRequestException);
  });
});

describe('parseSaveBody', () => {
  it('accepts every changeable field with the right shape', () => {
    const body = {
      version: 3,
      changes: {
        phone: 'a',
        email: 'b',
        address: 'c',
        allergies: [{ name: 'Latex', reaction: 'Rash', severity: 'mild' }],
        conditions: [{ name: 'Asthma', since: '1996', status: 'active' }],
        history: [{ title: 'Appendectomy', when: '2008' }],
      },
    };
    expect(parseSaveBody(body)).toEqual(body);
  });

  it.each([
    ['version missing', { changes: { phone: 'a' } }],
    ['version zero', { version: 0, changes: { phone: 'a' } }],
    ['version fractional', { version: 1.5, changes: { phone: 'a' } }],
    ['empty changes', { version: 1, changes: {} }],
    ['unknown field', { version: 1, changes: { id: 'x' } }],
    ['bad severity', { version: 1, changes: { allergies: [{ name: 'a', reaction: 'b', severity: 'huge' }] } }],
    ['bad status', { version: 1, changes: { conditions: [{ name: 'a', since: 'b', status: 'gone' }] } }],
    ['list not an array', { version: 1, changes: { history: 'x' } }],
  ])('rejects %s', (_name, body) => {
    expect(() => parseSaveBody(body)).toThrow(BadRequestException);
  });
});
