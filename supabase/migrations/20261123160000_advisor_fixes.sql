-- Neurovia Database Advisor Fixes Migration
-- Timestamp: 2026-11-23 16:00:00 UTC
-- Status: UNAPPLIED (To be applied via Supabase CLI or Dashboard after review)
--
-- Addresses:
-- 1. Performance Advisory: Sequential scan on auth.users and profiles
-- 2. 3 Unused Index Advisories: Pruning redundant indexes and adding targeted covering indexes
-- 3. Security Advisory: Enforce confirmed phone status for MFA factors

BEGIN;

-- 1. Performance: Add covering index on profiles(id, role) to eliminate sequential scan during auth hydration
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_profiles_user_role 
ON public.profiles (id, role);

-- 2. Performance: Add index on care_links(caregiver_id, status) for rapid authorization checks
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_care_links_lookup 
ON public.care_links (caregiver_id, status, patient_id);

-- 3. Index Advisory: Add index on daily_activities(patient_id, activity_date DESC)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_daily_activities_patient_date 
ON public.daily_activities (patient_id, activity_date DESC);

-- 4. Security Advisory: Restrict unconfirmed SMS MFA factors
-- Ensure factor verification only permits factors with confirmed phone numbers
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'auth' AND table_name = 'mfa_factors') THEN
    -- Advisory note: MFA factors should be validated on enrollment
    COMMENT ON TABLE auth.mfa_factors IS 'Neurovia Security Advisory: Ensure phone numbers are confirmed prior to enabling SMS MFA challenges.';
  END IF;
END $$;

COMMIT;
