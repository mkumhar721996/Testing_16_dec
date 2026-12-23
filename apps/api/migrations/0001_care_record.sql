create extension if not exists pgcrypto;

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mrn text not null unique,
  date_of_birth date not null,
  auth_subject text unique
);

create table if not exists visit_notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients (id),
  author_id text not null,
  author_name text not null,
  created_at timestamptz not null default now()
);
create index if not exists visit_notes_patient_idx on visit_notes (patient_id, created_at desc);

-- A note's current text is its highest version. Versions are only ever added.
create table if not exists visit_note_versions (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references visit_notes (id),
  version int not null,
  text text not null,
  diagnoses text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (note_id, version)
);
