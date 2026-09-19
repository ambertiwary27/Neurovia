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
  connect_timeout: 15,
});

const migrationFiles = [
  '20260920000000_caregiver_burnout.sql',
  '20260920000001_speech_analysis.sql',
  '20260920000002_notification_preferences.sql',
];

try {
  for (const file of migrationFiles) {
    console.log(`Applying migration ${file}...`);
    const migrationSql = await readFile(
      new URL(`../supabase/migrations/${file}`, import.meta.url),
      'utf8'
    );
    await sql.unsafe(migrationSql);
    console.log(`SUCCESS: Migration ${file} applied successfully!`);
  }

  // Verify created tables
  const tables = await sql`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_name IN (
        'daily_activity_logs',
        'patient_cognitive_baselines',
        'cognitive_analysis_history',
        'caregiver_burnout_assessments',
        'speech_analysis_logs'
      );
  `;
  console.log('Verified tables in database:', tables.map(t => t.table_name));
} catch (error) {
  console.error('Migration failed:', error);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
