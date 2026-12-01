import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/server/runtime";

const PATIENT_SCOPED_TABLES = [
  "memory_items",
  "reminders",
  "reminder_history",
  "family_members",
  "game_progress",
  "safety_zones",
  "patient_locations",
  "safety_alerts",
  "care_notifications",
  "ai_decisions",
  "daily_activity_logs",
  "patient_cognitive_baselines",
  "cognitive_analysis_history",
  "caregiver_burnout_assessments",
  "speech_analysis_logs",
  "patient_secrets",
  "notification_preferences",
  "activity_sessions",
  "patient_details",
] as const;

/**
 * Deletes all patient/care data and uploaded media objects for a user UUID
 * while keeping the user's profile, subscription, and auth login intact.
 */
export async function clearUserDatabaseData(userId: string) {
  const mediaRows = await env.DB.prepare(
    "SELECT object_key FROM memory_items WHERE patient_email = ?1"
  )
    .bind(userId)
    .all<{ object_key?: string }>()
    .catch(() => ({ results: [] }));

  for (const row of mediaRows.results ?? []) {
    if (row.object_key) {
      await env.BUCKET.delete(row.object_key).catch(() => {});
    }
  }

  for (const table of PATIENT_SCOPED_TABLES) {
    await env.DB.prepare(`DELETE FROM ${table} WHERE patient_email = ?1`)
      .bind(userId)
      .run()
      .catch(() => {});
  }

  await env.DB.prepare(
    "DELETE FROM appointments WHERE patient_email = ?1 OR doctor_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare(
    "DELETE FROM doctor_patient_links WHERE patient_email = ?1 OR doctor_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare(
    "DELETE FROM caregiver_checkins WHERE caregiver_email = ?1 OR patient_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare(
    "DELETE FROM caregiver_patient_links WHERE patient_email = ?1 OR caregiver_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
}

/**
 * Pauses an account by revoking active care links, clearing live location
 * state, and resetting consent_accepted = 0 until the user signs back in.
 */
export async function deactivateUserAccount(userId: string) {
  const now = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE profiles SET consent_accepted = 0, linked_patient_email = NULL, updated_at = ?1 WHERE email = ?2"
  )
    .bind(now, userId)
    .run();

  for (const table of ["safety_zones", "patient_locations", "care_notifications"]) {
    await env.DB.prepare(`DELETE FROM ${table} WHERE patient_email = ?1`)
      .bind(userId)
      .run()
      .catch(() => {});
  }

  await env.DB.prepare(
    "DELETE FROM doctor_patient_links WHERE patient_email = ?1 OR doctor_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare(
    "DELETE FROM caregiver_checkins WHERE caregiver_email = ?1 OR patient_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare(
    "DELETE FROM caregiver_patient_links WHERE patient_email = ?1 OR caregiver_email = ?1"
  )
    .bind(userId)
    .run()
    .catch(() => {});
}

/**
 * Permanently erases all user database records, anonymizes payment audit rows,
 * removes the profile, and deletes the Supabase Auth user when configured.
 */
export async function deleteUserAccount(userId: string) {
  await clearUserDatabaseData(userId);

  await env.DB.prepare("UPDATE payments SET user_id = NULL WHERE user_id = ?1")
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare("DELETE FROM subscriptions WHERE user_id = ?1")
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare("DELETE FROM doctor_profiles WHERE email = ?1")
    .bind(userId)
    .run()
    .catch(() => {});
  await env.DB.prepare("DELETE FROM profiles WHERE email = ?1")
    .bind(userId)
    .run();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && serviceRoleKey) {
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    await adminClient.auth.admin.deleteUser(userId).catch(() => {});
  }
}
