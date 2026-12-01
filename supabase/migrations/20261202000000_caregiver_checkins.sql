-- Private daily emotional check-in for caregivers (free on every plan, non-diagnostic)
CREATE TABLE IF NOT EXISTS caregiver_checkins (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  caregiver_email uuid NOT NULL REFERENCES profiles(email) ON DELETE CASCADE,
  patient_email uuid REFERENCES profiles(email) ON DELETE SET NULL,
  mood smallint NOT NULL CHECK (mood BETWEEN 1 AND 5),
  tags jsonb NOT NULL DEFAULT '[]'::jsonb,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_caregiver_checkins_caregiver_created
  ON caregiver_checkins (caregiver_email, created_at DESC);

ALTER TABLE caregiver_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY caregiver_checkins_select
  ON caregiver_checkins
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = caregiver_email);

CREATE POLICY caregiver_checkins_insert
  ON caregiver_checkins
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = caregiver_email);

CREATE POLICY caregiver_checkins_delete
  ON caregiver_checkins
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = caregiver_email);
