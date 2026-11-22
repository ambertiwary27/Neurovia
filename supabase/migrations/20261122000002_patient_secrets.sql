-- Migration: 20261122000002_patient_secrets.sql
-- Dedicated patient secrets table with strict RLS to prevent secret exposure in clinical notes

CREATE TABLE IF NOT EXISTS patient_secrets (
  patient_email uuid PRIMARY KEY REFERENCES profiles(email) ON DELETE CASCADE,
  callmebot_api_key text DEFAULT '' NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE patient_secrets ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'patient_secrets' AND policyname = 'Caregivers can manage patient secrets'
  ) THEN
    CREATE POLICY "Caregivers can manage patient secrets"
      ON patient_secrets
      FOR ALL
      TO authenticated
      USING (neurovia_private.can_care(patient_email))
      WITH CHECK (neurovia_private.can_care(patient_email));
  END IF;
END $$;
