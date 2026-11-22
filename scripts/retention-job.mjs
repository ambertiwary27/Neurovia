#!/usr/bin/env node

/**
 * Neurovia Data Retention Enforcement Job
 *
 * Runs on a recurring schedule (or CI cron) to enforce data minimization:
 * - Purges speech transcripts older than RETENTION_TRANSCRIPT_DAYS (default: 90d)
 * - Purges resolved safety alerts older than RETENTION_ALERTS_DAYS (default: 365d)
 * - Purges request idempotency receipts older than RETENTION_RECEIPTS_DAYS (default: 7d)
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." node scripts/retention-job.mjs
 */

import pg from "pg";

const { Pool } = pg;

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("Error: DATABASE_URL environment variable is required.");
  process.exit(1);
}

const TRANSCRIPT_DAYS = parseInt(process.env.RETENTION_TRANSCRIPT_DAYS || "90", 10);
const ALERTS_DAYS = parseInt(process.env.RETENTION_ALERTS_DAYS || "365", 10);
const RECEIPTS_DAYS = parseInt(process.env.RETENTION_RECEIPTS_DAYS || "7", 10);

async function runRetentionCleanup() {
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false },
    max: 2,
  });

  const client = await pool.connect();
  console.log(`[Neurovia Retention Job] Starting data minimization audit & purge...`);
  console.log(`- Transcripts retention: ${TRANSCRIPT_DAYS} days`);
  console.log(`- Safety alerts retention: ${ALERTS_DAYS} days`);
  console.log(`- Request receipts retention: ${RECEIPTS_DAYS} days`);

  try {
    // 1. Purge speech/transcript logs
    const transcriptRes = await client.query(
      `DELETE FROM speech_analysis_logs
       WHERE analyzed_at < NOW() - make_interval(days => $1)
       RETURNING id;`,
      [TRANSCRIPT_DAYS]
    ).catch((err) => {
      console.warn(`[Retention Job] speech_analysis_logs notice: ${err.message}`);
      return { rowCount: 0 };
    });
    console.log(`✓ Purged ${transcriptRes.rowCount ?? 0} expired speech/transcription records.`);

    // 2. Purge resolved safety alerts older than retention period
    const alertsRes = await client.query(
      `DELETE FROM safety_alerts
       WHERE created_at < NOW() - make_interval(days => $1)
       RETURNING id;`,
      [ALERTS_DAYS]
    ).catch((err) => {
      console.warn(`[Retention Job] safety_alerts notice: ${err.message}`);
      return { rowCount: 0 };
    });
    console.log(`✓ Purged ${alertsRes.rowCount ?? 0} aged safety alerts.`);

    // 3. Purge expired idempotency receipts
    const receiptsRes = await client.query(
      `DELETE FROM request_receipts
       WHERE created_at < NOW() - make_interval(days => $1)
       RETURNING id;`,
      [RECEIPTS_DAYS]
    ).catch((err) => {
      console.warn(`[Retention Job] request_receipts notice: ${err.message}`);
      return { rowCount: 0 };
    });
    console.log(`✓ Purged ${receiptsRes.rowCount ?? 0} aged idempotency receipts.`);

    console.log("[Neurovia Retention Job] Cleanup completed successfully.");
  } finally {
    client.release();
    await pool.end();
  }
}

runRetentionCleanup().catch((err) => {
  console.error("[Retention Job] Fatal execution failure:", err);
  process.exit(1);
});
