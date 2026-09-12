import postgres from 'postgres';
import { readFile } from 'node:fs/promises';
if(!process.env.DATABASE_URL){console.error('DATABASE_URL is missing from .env.local');process.exit(1)}
const password=decodeURIComponent(new URL(process.env.DATABASE_URL).password);
if(/^\[?(YOUR[-_ ]?PASSWORD|PASSWORD)\]?$/i.test(password)){console.error("Replace the database password placeholder in .env.local");process.exit(1)}
const ca = await readFile(
  new URL('../prod-ca-2021.crt', import.meta.url),
  'utf8'
);

const sql = postgres(process.env.DATABASE_URL, {
  ssl: {
    rejectUnauthorized: true,
    ca
  },
  prepare: false,
  max: 1,
  connect_timeout: 10
});
try {
 const [result]=await sql`select count(*)::int as tables, count(*) filter(where rowsecurity)::int as protected from pg_tables where schemaname='public'`;
 if(result.tables!==19||result.protected!==19)throw new Error('Expected all 19 Neurovia tables with RLS');
 const test=await readFile(new URL('../supabase/tests/authorization.sql',import.meta.url),'utf8');
 await sql.unsafe(test);
 console.log('PASS: database connection, schema, and four-identity authorization regression. Synthetic fixtures rolled back.');
} catch(error) {console.error('Database check failed:',error.code||'connection or assertion failure');process.exitCode=1;}
finally {await sql.end({timeout:5})}
