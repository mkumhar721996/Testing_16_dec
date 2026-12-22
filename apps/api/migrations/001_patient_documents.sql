CREATE TABLE patient_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('Scan', 'Lab report', 'Image')),
  name text NOT NULL,
  ext text NOT NULL CHECK (ext IN ('PDF', 'JPG', 'PNG')),
  mime text NOT NULL,
  size_bytes int NOT NULL CHECK (size_bytes <= 10485760),
  content bytea NOT NULL,
  uploaded_by text NOT NULL,
  uploaded_by_role text NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz NULL,
  removed_by text NULL
);

CREATE INDEX patient_documents_patient_added_idx ON patient_documents (patient_id, added_at DESC);
