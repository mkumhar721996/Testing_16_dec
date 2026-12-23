import { InteractionChecker } from './interaction-checker.service';
import { InteractionRules } from './types';

const rules: InteractionRules = {
  drugInteractions: [
    { drugA: 'Warfarin', drugB: 'Ibuprofen', description: 'raises the risk of bleeding.' },
  ],
  allergenCrossReactions: [
    { allergen: 'Penicillin', drug: 'Amoxicillin', description: 'Amoxicillin is a penicillin-type antibiotic.' },
  ],
};

describe('InteractionChecker', () => {
  const checker = new InteractionChecker({ loadRules: async () => rules });

  it('flags an interaction with an existing medication', async () => {
    const hits = await checker.check(' ibuprofen ', [{ medication: 'Warfarin' }], []);
    expect(hits).toEqual([expect.objectContaining({ kind: 'medication', with: 'Warfarin' })]);
  });

  it('flags an allergy match', async () => {
    const hits = await checker.check('Amoxicillin', [], [{ name: 'Penicillin (rash)' }]);
    expect(hits).toEqual([expect.objectContaining({ kind: 'allergy', with: 'Penicillin (rash)' })]);
    expect(hits[0].message).toContain('Matches the allergy on record');
  });

  it('returns no hits when nothing interacts', async () => {
    const hits = await checker.check(
      'Atorvastatin',
      [{ medication: 'Warfarin' }],
      [{ name: 'Penicillin (rash)' }],
    );
    expect(hits).toEqual([]);
  });
});
