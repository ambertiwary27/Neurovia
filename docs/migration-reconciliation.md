# Neurovia Database Migration Reconciliation Guide

**Date:** November 23, 2026  
**Target Environment:** Supabase PostgreSQL (Production / Staging)

---

## 1. Overview of Existing Schema & Later Migrations

The repository contains migration files that define the current schema. In environments where tables already exist directly in the database (e.g. created through dashboard prototyping or direct SQL editor runs), running `supabase db push` or raw migration files may cause duplicate table or conflict errors.

The three migrations to reconcile are:
1. `20261122000000_payments_subscriptions.sql` (`subscriptions`, `payment_orders`, `webhook_events`)
2. `20261122000001_doctor_verification_linking.sql` (`doctor_registrations`, `clinical_invites`)
3. `20261122000002_patient_secrets.sql` (`patient_emergency_keys`)

---

## 2. Safe Reconciliation Procedure (Without Re-running DDL)

To mark these migrations as applied in Supabase Migration Tracking (`supabase_migrations.schema_migrations`) without modifying database state:

### Method A: Supabase CLI `repair` Command (Recommended)

Run the following commands using the Supabase CLI in your terminal:

```bash
# Mark each migration as applied without executing the SQL payload
supabase migration repair --status applied 20261122000000
supabase migration repair --status applied 20261122000001
supabase migration repair --status applied 20261122000002
```

### Method B: Direct SQL Record Insert (Dashboard SQL Editor)

If you are using the Supabase Web Dashboard SQL editor directly:

```sql
-- Insert migration records into the internal schema migration tracking table
INSERT INTO supabase_migrations.schema_migrations (version)
VALUES 
  ('20261122000000'),
  ('20261122000001'),
  ('20261122000002')
ON CONFLICT (version) DO NOTHING;
```

---

## 3. Verification

Verify that the migration history is cleanly synchronized:

```bash
supabase migration list
```

All migrations should display status `Applied (local & remote)`.
