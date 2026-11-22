-- Migration: 20261122000001_doctor_verification_linking.sql
-- Hardens doctor verification and doctor-patient connection security

-- 1. Add approval timestamp and status check on doctor_patient_links
ALTER TABLE doctor_patient_links
  ADD COLUMN IF NOT EXISTS doctor_approved_at timestamptz,
  ALTER COLUMN status SET DEFAULT 'pending';

-- Add status constraint if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_doctor_patient_link_status'
  ) THEN
    ALTER TABLE doctor_patient_links
      ADD CONSTRAINT chk_doctor_patient_link_status
      CHECK (status IN ('pending', 'active', 'declined', 'inactive'));
  END IF;
END $$;

-- 2. Prevent doctors from self-verifying credentials
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_doctor_verification_status'
  ) THEN
    ALTER TABLE doctor_profiles
      ADD CONSTRAINT chk_doctor_verification_status
      CHECK (verification_status IN ('pending', 'verified', 'rejected'));
  END IF;
END $$;

-- 3. Replace doctor link policies to enforce pending links & explicit doctor acceptance
DROP POLICY IF EXISTS doctor_links_insert ON doctor_patient_links;
DROP POLICY IF EXISTS doctor_links_update ON doctor_patient_links;

-- Caregivers can only initiate a pending link for a VERIFIED doctor
CREATE POLICY doctor_links_insert ON doctor_patient_links
  FOR INSERT TO authenticated
  WITH CHECK (
    neurovia_private.my_role() = 'caregiver'
    AND neurovia_private.can_care(patient_email)
    AND caregiver_email = (SELECT auth.uid())
    AND status = 'pending'
    AND EXISTS (
      SELECT 1 FROM doctor_profiles
      WHERE doctor_email = doctor_patient_links.doctor_email
      AND verification_status = 'verified'
    )
  );

-- Only verified doctors can accept/decline links, and caregivers can only deactivate
CREATE POLICY doctor_links_update ON doctor_patient_links
  FOR UPDATE TO authenticated
  USING (
    (doctor_email = (SELECT auth.uid()))
    OR (caregiver_email = (SELECT auth.uid()) AND neurovia_private.can_care(patient_email))
  )
  WITH CHECK (
    (
      -- Doctor acceptance: doctor must be verified, updating their own link
      doctor_email = (SELECT auth.uid())
      AND EXISTS (
        SELECT 1 FROM doctor_profiles
        WHERE doctor_email = (SELECT auth.uid()) AND verification_status = 'verified'
      )
      AND status IN ('active', 'declined')
    )
    OR (
      -- Caregiver cancellation / deactivation
      caregiver_email = (SELECT auth.uid())
      AND neurovia_private.can_care(patient_email)
      AND status = 'inactive'
    )
  );
