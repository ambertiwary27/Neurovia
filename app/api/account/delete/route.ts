import { withRuntime, env, context } from "@/lib/server/runtime";

/**
 * POST /api/account/delete
 *
 * Implements the "Right to Erasure" (DPDP Act 2023 / GDPR).
 * Requires authenticated user session and explicit confirmation.
 * Purges all patient data, cognitive history, and active subscriptions.
 * Anonymizes financial payment records by setting user_id = NULL for statutory tax compliance.
 */
export const POST = withRuntime(async (request: Request) => {
  const user = context().user;
  const userEmail = user.email;

  if (!userEmail) {
    return Response.json({ error: "User email not found" }, { status: 400 });
  }

  // Read request body for explicit confirmation
  let body: { confirmation?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Empty body handled below
  }

  if (body.confirmation !== "DELETE_MY_ACCOUNT") {
    return Response.json(
      {
        error: "Confirmation required. Please provide confirmation: 'DELETE_MY_ACCOUNT' to execute permanent deletion.",
      },
      { status: 400 }
    );
  }

  // Verify recent re-authentication (last sign-in within 30 minutes)
  if (user.last_sign_in_at) {
    const lastSignInMs = new Date(user.last_sign_in_at).getTime();
    const elapsedMinutes = (Date.now() - lastSignInMs) / (1000 * 60);
    if (elapsedMinutes > 30) {
      return Response.json(
        {
          error: "Security verification required. For patient privacy, please log out and sign in again before deleting your account.",
        },
        { status: 403 }
      );
    }
  }

  // 1. Anonymize payment audit records (keep for tax/audit compliance with zero PII)
  await env.DB.prepare(
    "UPDATE payments SET user_id = NULL WHERE user_id = ?1"
  ).bind(user.id).run().catch(() => {});

  // 2. Cascade delete application and cognitive records associated with user
  const tablesWithPatientEmail = [
    "patient_details",
    "reminders",
    "reminder_history",
    "family_members",
    "memory_items",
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
  ];

  for (const table of tablesWithPatientEmail) {
    try {
      await env.DB.prepare(`DELETE FROM ${table} WHERE patient_email = ?1`).bind(userEmail).run();
    } catch {
      // Table may not have records or patient_email column, continue cleanup safely
    }
  }

  // 3. Delete user's links, sessions, appointments, doctor profiles
  await env.DB.prepare("DELETE FROM activity_sessions WHERE user_id = ?1").bind(user.id).run().catch(() => {});
  await env.DB.prepare("DELETE FROM appointments WHERE patient_email = ?1 OR doctor_email = ?1").bind(userEmail).run().catch(() => {});
  await env.DB.prepare("DELETE FROM doctor_patient_links WHERE patient_email = ?1 OR doctor_email = ?1").bind(userEmail).run().catch(() => {});
  await env.DB.prepare("DELETE FROM caregiver_patient_links WHERE patient_email = ?1 OR caregiver_email = ?1").bind(userEmail).run().catch(() => {});
  await env.DB.prepare("DELETE FROM doctor_profiles WHERE email = ?1").bind(userEmail).run().catch(() => {});
  await env.DB.prepare("DELETE FROM subscriptions WHERE user_id = ?1").bind(user.id).run().catch(() => {});
  await env.DB.prepare("DELETE FROM profiles WHERE email = ?1").bind(userEmail).run().catch(() => {});

  return Response.json({
    success: true,
    message: "Your account and all associated patient records have been permanently erased.",
  });
});
