CREATE TABLE IF NOT EXISTS clinical_background_entries (
  id uuid PRIMARY KEY,
  patient_id uuid NOT NULL,
  category text NOT NULL CHECK (category IN ('history', 'allergies', 'conditions')),
  name text NOT NULL,
  status text NOT NULL,
  detail text NOT NULL DEFAULT '',
  updated_by_id text,
  updated_by_name text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS clinical_background_entries_patient_idx
  ON clinical_background_entries (patient_id)
  WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS clinical_background_versions (
  patient_id uuid PRIMARY KEY,
  version integer NOT NULL DEFAULT 0,
  last_updated_by_name text,
  last_updated_at timestamptz
);

CREATE TABLE IF NOT EXISTS care_team_assignments (
  clinician_id text NOT NULL,
  patient_id uuid NOT NULL,
  PRIMARY KEY (clinician_id, patient_id)
);

-- Rollback (kept as a comment; older code does not use these tables):
-- DROP TABLE care_team_assignments;
-- DROP TABLE clinical_background_versions;
-- DROP TABLE clinical_background_entries;
