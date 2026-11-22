import { env, context, withRuntime } from "@/lib/server/runtime";
import { generateCognitiveAnalysis } from "@/lib/ml/cognitive-analysis";
import type { DailyActivityLog } from "@/lib/services/activityService";
import type { PatientBaseline } from "@/lib/ml/features";

async function handleGET(request: Request) {
  const verified = context().user;
  const url = new URL(request.url);
  const requestedPatient = url.searchParams.get("patientEmail");

  if (requestedPatient !== null) {
    if (
      typeof requestedPatient !== "string" ||
      requestedPatient.length < 3 ||
      requestedPatient.length > 255 ||
      !/^[a-zA-Z0-9@._+-]{3,255}$/.test(requestedPatient)
    ) {
      return Response.json({ error: "Invalid patientEmail parameter format" }, { status: 400 });
    }
  }

  // Check user role
  const profile = await env.DB.prepare("SELECT email, role FROM profiles WHERE email=?")
    .bind(verified.id)
    .first<{ email: string; role: string }>();

  if (!profile) {
    return Response.json({ error: "Profile not found" }, { status: 404 });
  }

  let targetPatient = profile.role === "patient" ? verified.id : null;

  if (profile.role === "caregiver") {
    if (requestedPatient) {
      const link = await env.DB.prepare(
        "SELECT patient_id FROM caregiver_patient_links WHERE caregiver_id=? AND patient_id=? AND status='active'",
      )
        .bind(verified.id, requestedPatient)
        .first();
      if (link) targetPatient = requestedPatient;
    } else {
      const link = await env.DB.prepare(
        "SELECT patient_id FROM caregiver_patient_links WHERE caregiver_id=? AND status='active' ORDER BY id DESC LIMIT 1",
      )
        .bind(verified.id)
        .first<{ patient_id: string }>();
      targetPatient = link?.patient_id || null;
    }
  } else if (profile.role === "doctor" && requestedPatient) {
    const link = await env.DB.prepare(
      "SELECT 1 FROM doctor_patient_links WHERE doctor_email=? AND patient_email=? AND status='active'",
    )
      .bind(verified.id, requestedPatient)
      .first();
    if (link) targetPatient = requestedPatient;
  }

  if (!targetPatient) {
    return Response.json({ error: "Patient not found or unauthorized" }, { status: 403 });
  }

  const sessionRows = await env.DB.prepare(
    "SELECT * FROM activity_sessions WHERE patient_email=? ORDER BY completed_at DESC LIMIT 500",
  )
    .bind(targetPatient)
    .all();

  const activityRows = await env.DB.prepare(
    "SELECT * FROM daily_activity_logs WHERE patient_email=? ORDER BY activity_date DESC LIMIT 60",
  )
    .bind(targetPatient)
    .all<DailyActivityLog>();

  const baselineRow = await env.DB.prepare(
    "SELECT * FROM patient_cognitive_baselines WHERE patient_email=?",
  )
    .bind(targetPatient)
    .first<PatientBaseline>();

  const analysis = generateCognitiveAnalysis({
    patientId: targetPatient,
    gameSessions: sessionRows.results as any,
    activityLogs: activityRows.results,
    baseline: baselineRow,
  });

  return Response.json(analysis);
}

export const GET = withRuntime(handleGET);
export const runtime = "nodejs";
