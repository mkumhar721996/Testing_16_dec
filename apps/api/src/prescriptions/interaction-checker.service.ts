import { Allergy, InteractionHit, InteractionRules, Medication } from './types';

export interface InteractionRulesSource {
  loadRules(): Promise<InteractionRules>;
}

export const INTERACTION_RULES_SOURCE = Symbol('INTERACTION_RULES_SOURCE');

const norm = (value: string): string => value.trim().toLowerCase();

/** "Penicillin (rash)" -> "penicillin": the substance without its reaction note. */
const allergenOf = (allergy: Allergy): string => norm(allergy.name.replace(/\(.*\)\s*$/, ''));

export class InteractionChecker {
  constructor(private readonly source: InteractionRulesSource) {}

  async check(medication: string, existing: Medication[], allergies: Allergy[]): Promise<InteractionHit[]> {
    const rules = await this.source.loadRules();
    const drug = norm(medication);
    const hits: InteractionHit[] = [];

    for (const current of existing) {
      const other = norm(current.medication);
      const rule = rules.drugInteractions.find(
        (r) =>
          (norm(r.drugA) === drug && norm(r.drugB) === other) ||
          (norm(r.drugB) === drug && norm(r.drugA) === other),
      );
      if (rule) {
        hits.push({
          kind: 'medication',
          with: current.medication,
          message: `Interacts with your existing medication ${current.medication}: ${rule.description}`,
        });
      }
    }

    for (const allergy of allergies) {
      const allergen = allergenOf(allergy);
      const rule = rules.allergenCrossReactions.find(
        (r) => norm(r.allergen) === allergen && norm(r.drug) === drug,
      );
      if (rule) {
        hits.push({
          kind: 'allergy',
          with: allergy.name,
          message: `Matches the allergy on record: ${allergy.name}. ${rule.description}`,
        });
      }
    }

    return hits;
  }
}
