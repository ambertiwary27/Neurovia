import { withRuntime, env, context } from "@/lib/server/runtime";

/**
 * GET /api/account/export
 *
 * Implements the "Right to Data Portability" (DPDP Act 2023 / GDPR).
 * Requires authenticated user session.
 * Exports all cognitive wellness telemetry, patient details, and care logs
 * in structured, machine-readable JSON format.
 */
export const GET = withRuntime(async () => {
  const user = context().user;
  const userEmail = user.email;

  if (!userEmail) {
    return Response.json({ error: "User email not found" }, { status: 400 });
  }

  // Retrieve user profile
  const profile = await env.DB.prepare(
    "SELECT email, display_name, role, preferred_language, consent_accepted FROM profiles WHERE email = ?1"
  ).bind(userEmail).first<Record<string, unknown>>().catch(() => null);

  // Retrieve patient details (excluding write-only secrets)
  const patientDetails = await env.DB.prepare(
    "SELECT * FROM patient_details WHERE patient_email = ?1"
  ).bind(userEmail).first<Record<string, unknown>>().catch(() => null);

  // Redact secrets if present
  if (patientDetails && "callmebot_api_key" in patientDetails) {
    delete patientDetails.callmebot_api_key;
  }

  // Retrieve reminders
  const reminders = await env.DB.prepare(
    "SELECT id, title, note, due_at, type, completed, created_at FROM reminders WHERE patient_email = ?1"
  ).bind(userEmail).all().catch(() => ({ results: [] }));

  // Retrieve family members
  const familyMembers = await env.DB.prepare(
    "SELECT id, name, relationship, notes, created_at FROM family_members WHERE patient_email = ?1"
  ).bind(userEmail).all().catch(() => ({ results: [] }));

  // Retrieve recent game progress
  const gameProgress = await env.DB.prepare(
    "SELECT game_name, current_level, highest_score, total_played, updated_at FROM game_progress WHERE patient_email = ?1"
  ).bind(userEmail).all().catch(() => ({ results: [] }));

  // Retrieve recent activity sessions
  const activitySessions = await env.DB.prepare(
    "SELECT id, activity, score, level, duration_seconds, completed_at FROM activity_sessions WHERE user_id = ?1 ORDER BY completed_at DESC LIMIT 100"
  ).bind(user.id).all().catch(() => ({ results: [] }));

  // Retrieve daily logs
  const dailyLogs = await env.DB.prepare(
    "SELECT * FROM daily_activity_logs WHERE patient_email = ?1 ORDER BY activity_date DESC LIMIT 90"
  ).bind(user.id).all().catch(() => ({ results: [] }));

  // Retrieve private caregiver check-ins
  const caregiverCheckins = await env.DB.prepare(
    "SELECT id, mood, tags, note, created_at FROM caregiver_checkins WHERE caregiver_email = ?1 ORDER BY created_at DESC LIMIT 90"
  ).bind(user.id).all().catch(() => ({ results: [] }));

  const exportPayload = {
    export_metadata: {
      platform: "Neurovia Cognitive Care",
      exported_at: new Date().toISOString(),
      user_id: user.id,
      patient_email: userEmail,
      legal_framework: "DPDP Act 2023 / GDPR Data Portability",
    },
    profile: profile || { email: userEmail },
    patient_details: patientDetails,
    reminders: reminders.results ?? [],
    family_members: familyMembers.results ?? [],
    game_progress: gameProgress.results ?? [],
    activity_sessions: activitySessions.results ?? [],
    daily_activity_logs: dailyLogs.results ?? [],
    caregiver_checkins: caregiverCheckins.results ?? [],
  };

  const jsonStr = JSON.stringify(exportPayload, null, 2);
  const filename = `neurovia-patient-data-${new Date().toISOString().split("T")[0]}.json`;

  return new Response(jsonStr, {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store, private",
    },
  });
});
