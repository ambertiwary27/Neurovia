import postgres from 'postgres';
import { readFile } from 'node:fs/promises';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing from .env.local');
  process.exit(1);
}

const ca = await readFile(new URL('../prod-ca-2021.crt', import.meta.url), 'utf8');

const sql = postgres(process.env.DATABASE_URL, {
  ssl: {
    rejectUnauthorized: true,
    ca,
  },
  prepare: false,
  max: 1,
  connect_timeout: 10,
});

try {
  console.log('Reading migration SQL...');
  const migrationSql = await readFile(
    new URL('../supabase/migrations/20260918000000_cognitive_monitoring_xai.sql', import.meta.url),
    'utf8'
  );

  console.log('Applying migration to database...');
  await sql.unsafe(migrationSql);
  console.log('SUCCESS: Migration 20260918000000_cognitive_monitoring_xai applied successfully!');

  // Verify created tables
  const tables = await sql`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_name IN ('daily_activity_logs', 'patient_cognitive_baselines', 'cognitive_analysis_history');
  `;
  console.log('Verified tables in database:', tables.map(t => t.table_name));
} catch (error) {
  console.error('Migration failed:', error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
