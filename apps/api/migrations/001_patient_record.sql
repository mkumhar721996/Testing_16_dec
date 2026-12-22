CREATE TABLE IF NOT EXISTS patient_record (
  id uuid PRIMARY KEY,
  first_name text NOT NULL,
  last_name text NOT NULL,
  date_of_birth date NOT NULL,
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  history jsonb NOT NULL DEFAULT '[]'::jsonb,
  allergies jsonb NOT NULL DEFAULT '[]'::jsonb,
  conditions jsonb NOT NULL DEFAULT '[]'::jsonb,
  version integer NOT NULL DEFAULT 1,
  possible_duplicate_of uuid NULL,
  last_saved_at timestamptz NOT NULL DEFAULT now(),
  last_saved_by text NOT NULL
);

-- Not unique: a matching new patient is allowed and flagged for review.
CREATE INDEX IF NOT EXISTS patient_record_identity_idx
  ON patient_record (lower(first_name), lower(last_name), date_of_birth);
