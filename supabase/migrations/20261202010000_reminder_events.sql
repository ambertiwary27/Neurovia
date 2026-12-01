-- Feature 1: Reminder confirmation events and missed-reminder tracking
ALTER TABLE reminders
  ADD COLUMN IF NOT EXISTS important integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS reminder_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reminder_id integer NOT NULL REFERENCES reminders(id) ON DELETE CASCADE,
  patient_email uuid NOT NULL REFERENCES profiles(email) ON DELETE CASCADE,
  due_at text NOT NULL,
  status text NOT NULL CHECK (status IN ('done', 'snoozed', 'missed')),
  acted_at timestamptz,
  alert_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reminder_id, due_at)
);

CREATE INDEX IF NOT EXISTS idx_reminder_events_patient_created
  ON reminder_events (patient_email, created_at DESC);

ALTER TABLE reminder_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY reminder_events_patient_all
  ON reminder_events
  FOR ALL
  TO authenticated
  USING (patient_email = (SELECT auth.uid()))
  WITH CHECK (patient_email = (SELECT auth.uid()));

CREATE POLICY reminder_events_caregiver_read
  ON reminder_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM caregiver_patient_links l
      WHERE l.patient_id = reminder_events.patient_email
        AND l.caregiver_id = (SELECT auth.uid())
        AND l.status = 'active'
    )
  );
