-- Migration: Caregiver Burnout Assessment (Zarit Burden Interview ZBI-12)
CREATE TABLE IF NOT EXISTS caregiver_burnout_assessments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  caregiver_email uuid NOT NULL REFERENCES profiles(email),
  patient_email uuid NOT NULL REFERENCES profiles(email),
  responses jsonb NOT NULL,        -- Array of 12 numbers (0-4)
  total_score smallint NOT NULL,    -- Sum: 0-48
  risk_level text NOT NULL,        -- 'low' | 'moderate' | 'high' | 'severe'
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_burnout_caregiver ON caregiver_burnout_assessments(caregiver_email);
CREATE INDEX IF NOT EXISTS idx_burnout_patient ON caregiver_burnout_assessments(patient_email);

ALTER TABLE caregiver_burnout_assessments ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'caregiver_burnout_read') THEN
    CREATE POLICY caregiver_burnout_read ON caregiver_burnout_assessments
      FOR SELECT USING (
        auth.uid() = caregiver_email OR
        auth.uid() = patient_email OR
        EXISTS (
          SELECT 1 FROM doctor_patient_links dpl
          WHERE dpl.doctor_email = auth.uid()
            AND dpl.patient_email = caregiver_burnout_assessments.patient_email
            AND dpl.status = 'active'
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'caregiver_burnout_write') THEN
    CREATE POLICY caregiver_burnout_write ON caregiver_burnout_assessments
      FOR INSERT WITH CHECK (auth.uid() = caregiver_email);
  END IF;
END $$;
