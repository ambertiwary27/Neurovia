#!/usr/bin/env node
/**
 * scripts/verify-doctor.mjs
 *
 * Owner-controlled doctor verification management CLI.
 * Inspects doctor credentials, verifies/rejects doctor accounts,
 * and generates audits of active links connected to unverified doctors.
 *
 * Usage:
 *   node scripts/verify-doctor.mjs report
 *   node scripts/verify-doctor.mjs verify <doctor-code-or-email>
 *   node scripts/verify-doctor.mjs reject <doctor-code-or-email>
 */

import postgres from "postgres";
import { readFileSync, existsSync } from "fs";
import { join } from "path";

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ Error: DATABASE_URL environment variable is required.");
  process.exit(1);
}

function getSslConfig() {
  const certPath = join(process.cwd(), "prod-ca-2021.crt");
  if (existsSync(certPath)) {
    return { rejectUnauthorized: true, ca: readFileSync(certPath, "utf8") };
  }
  return false;
}

const sql = postgres(DATABASE_URL, {
  prepare: false,
  ssl: getSslConfig(),
});

async function generateReport() {
  console.log("\n========================================================");
  console.log("   NEUROVIA CLINICIAN VERIFICATION & LINK AUDIT REPORT  ");
  console.log("========================================================\n");

  // 1. All Doctors and their verification status
  const doctors = await sql`
    SELECT dp.doctor_email, dp.doctor_code, dp.specialty, dp.hospital_clinic,
           dp.city, dp.state, dp.verification_status, p.display_name
    FROM doctor_profiles dp
    LEFT JOIN profiles p ON p.email = dp.doctor_email
    ORDER BY dp.verification_status, dp.doctor_code
  `;

  console.log(`🩺 Total Registered Doctors: ${doctors.length}\n`);
  for (const doc of doctors) {
    const statusIcon = doc.verification_status === "verified" ? "✅" : doc.verification_status === "rejected" ? "❌" : "⏳";
    console.log(`  ${statusIcon} [${doc.verification_status.toUpperCase()}] Code: ${doc.doctor_code} | Dr. ${doc.display_name || "Unknown"} (${doc.specialty})`);
    console.log(`     Clinic: ${doc.hospital_clinic || "N/A"}, ${doc.city}, ${doc.state} | Email: ${doc.doctor_email}\n`);
  }

  // 2. Active Links connected to Unverified Doctors (Risk Report)
  const riskyLinks = await sql`
    SELECT dpl.id, dpl.patient_email, dpl.caregiver_email, dpl.doctor_email,
           dpl.status, dp.doctor_code, dp.verification_status, p.display_name as patient_name
    FROM doctor_patient_links dpl
    JOIN doctor_profiles dp ON dp.doctor_email = dpl.doctor_email
    LEFT JOIN profiles p ON p.email = dpl.patient_email
    WHERE dpl.status = 'active' AND dp.verification_status != 'verified'
  `;

  console.log("--------------------------------------------------------");
  if (riskyLinks.length === 0) {
    console.log("🛡️  Zero active patient links connected to unverified doctors. Database is secure.\n");
  } else {
    console.warn(`⚠️  WARNING: Found ${riskyLinks.length} active link(s) to unverified doctors:\n`);
    for (const link of riskyLinks) {
      console.warn(`   - Link #${link.id}: Patient "${link.patient_name || link.patient_email}" -> Doctor Code: ${link.doctor_code} (Status: ${link.verification_status})`);
    }
    console.log("\n   Note: Per safety ground rules, existing links are NOT automatically deactivated to preserve continuity of care.");
    console.log("   Run 'node scripts/verify-doctor.mjs verify <doctor-code>' after verifying clinician credentials.\n");
  }

  console.log("========================================================\n");
}

async function updateDoctorStatus(target, newStatus) {
  const isUuid = /^[0-9a-f-]{36}$/i.test(target);
  const rows = isUuid
    ? await sql`UPDATE doctor_profiles SET verification_status = ${newStatus}, updated_at = now() WHERE doctor_email = ${target}::uuid RETURNING doctor_code, doctor_email, verification_status`
    : await sql`UPDATE doctor_profiles SET verification_status = ${newStatus}, updated_at = now() WHERE lower(doctor_code) = lower(${target}) RETURNING doctor_code, doctor_email, verification_status`;

  if (rows.length === 0) {
    console.error(`❌ No doctor found with code or email: ${target}`);
  } else {
    console.log(`✅ Doctor ${rows[0].doctor_code} (${rows[0].doctor_email}) is now marked as [${newStatus.toUpperCase()}].`);
  }
}

async function main() {
  const [,, command, target] = process.argv;

  try {
    if (!command || command === "report") {
      await generateReport();
    } else if (command === "verify") {
      if (!target) throw new Error("Doctor code or email required: node scripts/verify-doctor.mjs verify <code|uuid>");
      await updateDoctorStatus(target, "verified");
    } else if (command === "reject") {
      if (!target) throw new Error("Doctor code or email required: node scripts/verify-doctor.mjs reject <code|uuid>");
      await updateDoctorStatus(target, "rejected");
    } else {
      console.log("Usage: node scripts/verify-doctor.mjs [report|verify <target>|reject <target>]");
    }
  } catch (err) {
    console.error("Execution error:", err.message);
  } finally {
    await sql.end();
  }
}

main();
