-- Patient-entered health readings (STORY-056).
-- Down: drop table readings;
create extension if not exists pgcrypto;

create table if not exists readings (
  id uuid primary key default gen_random_uuid(),
  patient_id text not null,
  type text not null check (type in ('weight', 'blood_pressure', 'glucose', 'activity')),
  value numeric not null,
  value_secondary numeric,
  unit text not null,
  measured_at timestamptz not null,
  note text,
  source text not null check (source in ('web', 'mobile')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists readings_patient_measured_at_idx on readings (patient_id, measured_at desc);
