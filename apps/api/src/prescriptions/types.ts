export const FREQUENCIES = ['Once daily', 'Twice daily', 'Three times daily', 'As needed'] as const;

export interface Prescription {
  id: string;
  patientId: string;
  medication: string;
  dose: string;
  frequency: string;
  instructions: string | null;
  prescriberId: string;
  prescriberName: string;
  startedAt: string;
  status: 'active';
}

export type Medication = Pick<Prescription, 'medication'>;

/** `name` is how the allergy reads on the record, e.g. "Penicillin (rash)". */
export interface Allergy {
  name: string;
}

export interface InteractionHit {
  kind: 'medication' | 'allergy';
  with: string;
  message: string;
}

export interface DrugInteractionRule {
  drugA: string;
  drugB: string;
  description: string;
}

export interface AllergenCrossReactionRule {
  allergen: string;
  drug: string;
  description: string;
}

export interface InteractionRules {
  drugInteractions: DrugInteractionRule[];
  allergenCrossReactions: AllergenCrossReactionRule[];
}
