CREATE TABLE patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth0_sub text UNIQUE,
  first_name text NOT NULL,
  last_name text NOT NULL,
  date_of_birth date NOT NULL,
  sex text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  emergency_contact text NOT NULL DEFAULT '',
  review_flag boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX patients_duplicate_match_idx
  ON patients (lower(first_name), lower(last_name), date_of_birth);
