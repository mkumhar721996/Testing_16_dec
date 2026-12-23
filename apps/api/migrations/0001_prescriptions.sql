create extension if not exists pgcrypto;

create table if not exists prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id text not null,
  medication text not null,
  dose text not null,
  frequency text not null,
  instructions text,
  prescriber_id text not null,
  prescriber_name text not null,
  started_at timestamptz not null default now(),
  status text not null default 'active' check (status in ('active'))
);

create index if not exists prescriptions_patient_started_idx on prescriptions (patient_id, started_at desc);

create table if not exists drug_interactions (
  drug_a text not null,
  drug_b text not null,
  description text not null,
  primary key (drug_a, drug_b)
);

create table if not exists allergen_cross_reactions (
  allergen text not null,
  drug text not null,
  description text not null,
  primary key (allergen, drug)
);

-- Starter set only: placeholder content pending clinical review and sign-off.
insert into drug_interactions (drug_a, drug_b, description) values
  ('Warfarin', 'Ibuprofen', 'raises the risk of bleeding.'),
  ('Lisinopril', 'Ibuprofen', 'can reduce blood pressure control and affect the kidneys.')
on conflict do nothing;

insert into allergen_cross_reactions (allergen, drug, description) values
  ('Penicillin', 'Amoxicillin', 'Amoxicillin is a penicillin-type antibiotic.')
on conflict do nothing;
