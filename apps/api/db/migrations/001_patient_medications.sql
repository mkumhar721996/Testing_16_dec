create table if not exists patients (
  id uuid primary key,
  auth0_subject text unique,
  full_name text,
  mrn text
);

create table if not exists caregiver_links (
  caregiver_subject text,
  patient_id uuid references patients (id),
  primary key (caregiver_subject, patient_id)
);

create table if not exists medications (
  id uuid primary key,
  patient_id uuid references patients (id),
  name text not null,
  dose text not null,
  frequency text not null,
  status text not null check (status in ('current', 'discontinued')),
  purpose text,
  prescriber text,
  started_on date,
  instructions text
);
