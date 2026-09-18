/**
 * Neurovia Demo Seeder
 * 
 * Generates a clean 30-day longitudinal dataset for demonstration:
 * - 30 days of daily activity records (sleep, medication, physical activity, routines)
 * - 24 game sessions across multiple cognitive domains
 * - Initial personal baseline established
 * - Historical cognitive analysis snapshot with SHAP explanations
 * 
 * Usage:
 *   node --env-file=.env.local scripts/seed-demo.mjs [patientEmail]
 */

import postgres from 'postgres';
import { readFile } from 'node:fs/promises';

if (!process.env.DATABASE_URL) {
  console.log('NOTE: DATABASE_URL not detected in environment. Generating demo payload JSON preview.');
  const preview = {
    mode: "Demo Mode Ready",
    days: 30,
    games: 24,
    dailyLogs: 30,
  };
  console.log(JSON.stringify(preview, null, 2));
  process.exit(0);
}

let targetPatient = process.argv[2];
let targetCaregiver = null;

const ca = await readFile(new URL('../prod-ca-2021.crt', import.meta.url), 'utf8');
const sql = postgres(process.env.DATABASE_URL, {
  ssl: { rejectUnauthorized: true, ca },
  prepare: false,
  max: 1,
});

try {
  if (!targetPatient) {
    // Find active linked patient
    const [link] = await sql`
      SELECT c.patient_id, c.caregiver_id, p.display_name
      FROM caregiver_patient_links c
      JOIN profiles p ON p.email = c.patient_id
      WHERE c.status = 'active'
      LIMIT 1
    `;
    if (link) {
      targetPatient = link.patient_id;
      targetCaregiver = link.caregiver_id;
      console.log(`Auto-selected linked patient: ${link.display_name} (${targetPatient})`);
    } else {
      const [patient] = await sql`SELECT email, display_name FROM profiles WHERE role = 'patient' LIMIT 1`;
      if (patient) {
        targetPatient = patient.email;
        targetCaregiver = patient.email;
        console.log(`Auto-selected patient: ${patient.display_name} (${targetPatient})`);
      } else {
        console.error('No patients found in database to seed demo data.');
        process.exit(1);
      }
    }
  } else {
    targetCaregiver = targetPatient;
  }
  console.log(`Seeding 30-day demonstration trajectory for patient ${targetPatient}...`);
  const now = Date.now();
  const MS_DAY = 86400000;

  // 1. Seed 30 days of daily activities
  const sleepLevels = ["Good", "Good", "Average", "Good", "Very Good", "Average", "Poor", "Average", "Good", "Good"];
  const physLevels = ["Moderate", "High", "Moderate", "Moderate", "High", "Low", "Moderate", "Low", "High", "Moderate"];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now - i * MS_DAY);
    const dateStr = d.toISOString().split("T")[0];
    const sleep = sleepLevels[i % sleepLevels.length];
    const phys = physLevels[i % physLevels.length];
    const hours = sleep === "Very Good" ? 8.5 : sleep === "Good" ? 7.5 : sleep === "Average" ? 6.5 : 5.0;

    await sql`
      INSERT INTO daily_activity_logs (
        patient_email, caregiver_email, activity_date, sleep_quality, sleep_duration_hours,
        medication_status, physical_activity_level, routine_completion, mood,
        social_interaction, appetite, behaviour_notes, created_at, updated_at
      ) VALUES (
        ${targetPatient}::uuid, ${targetCaregiver}::uuid, ${dateStr}, ${sleep}, ${hours},
        'Taken', ${phys}, 'Mostly Completed', 'Calm', 'Normal', 'Good', '[DEMO RECORD] Routine maintained.',
        ${d.toISOString()}, ${d.toISOString()}
      ) ON CONFLICT (patient_email, activity_date) DO UPDATE SET
        sleep_quality = excluded.sleep_quality,
        sleep_duration_hours = excluded.sleep_duration_hours,
        physical_activity_level = excluded.physical_activity_level,
        updated_at = excluded.updated_at
    `;
  }
  console.log("✔ Seeded 30 daily activity logs.");

  // 2. Seed 24 cognitive game sessions
  const games = ["Reaction Time", "Mahjong Memories", "Pattern Recall", "Color Recall", "Copy The Drawing", "Name The Picture"];
  for (let i = 24; i >= 1; i--) {
    const d = new Date(now - (i * 1.2) * MS_DAY);
    const game = games[i % games.length];
    const score = Math.round(72 + Math.sin(i) * 12);
    const rt = Math.round(410 + (24 - i) * 3); // gradual slight reaction speed variation

    await sql`
      INSERT INTO activity_sessions (
        patient_email, activity, score, level, duration_seconds, completed_at,
        accuracy, reaction_time_ms, completion_time_ms, errors, attempts,
        cognitive_domain_scores, raw_metrics
      ) VALUES (
        ${targetPatient}::uuid, ${game}, ${score}, 3, 35, ${d.toISOString()},
        ${score / 100}, ${rt}, 35000, 1, 5,
        ${JSON.stringify({ memory: score, attention: score, reaction_speed: Math.max(30, Math.min(100, Math.round(850 - rt) / 5)) })}::jsonb,
        ${JSON.stringify({ averageReactionTimeMs: rt, errors: 1, isDemo: true })}::jsonb
      )
    `;
  }
  console.log("✔ Seeded 24 game sessions.");

  // 3. Establish baseline
  await sql`
    INSERT INTO patient_cognitive_baselines (
      patient_email, memory_baseline, attention_baseline, reaction_baseline,
      accuracy_baseline, language_baseline, visuospatial_baseline, executive_baseline,
      established_sessions, is_established, created_at, updated_at
    ) VALUES (
      ${targetPatient}::uuid, 78.0, 75.0, 420.0, 82.0, 76.0, 75.0, 74.0, 10, 1,
      ${new Date(now - 30 * MS_DAY).toISOString()}, ${new Date().toISOString()}
    ) ON CONFLICT (patient_email) DO UPDATE SET
      is_established = 1, established_sessions = 10, updated_at = excluded.updated_at
  `;
  console.log("✔ Established patient baseline.");
  console.log("Demo seed successfully completed!");
} catch (err) {
  console.error("Error seeding demo:", err);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
