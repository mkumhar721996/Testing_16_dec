CREATE TABLE IF NOT EXISTS clinicians (
  id   text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE IF NOT EXISTS weekly_working_hours (
  clinician_id text     NOT NULL REFERENCES clinicians (id) ON DELETE CASCADE,
  weekday      smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  start_time   time     NOT NULL,
  end_time     time     NOT NULL,
  PRIMARY KEY (clinician_id, weekday),
  CHECK (start_time < end_time)
);

CREATE TABLE IF NOT EXISTS availability_exceptions (
  id           uuid PRIMARY KEY,
  clinician_id text NOT NULL REFERENCES clinicians (id) ON DELETE CASCADE,
  type         text NOT NULL CHECK (type IN ('leave', 'training', 'other')),
  start_date   date NOT NULL,
  end_date     date NOT NULL,
  note         text NOT NULL DEFAULT '',
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS availability_exceptions_clinician_idx
  ON availability_exceptions (clinician_id, start_date);

-- Rollback (run by hand):
-- DROP TABLE availability_exceptions;
-- DROP TABLE weekly_working_hours;
-- DROP TABLE clinicians;
