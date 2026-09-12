// Runtime persistence now uses request-scoped Postgres with authenticated RLS.
// db/schema.ts and drizzle/ remain historical D1 references; never apply them to Supabase.
import { env } from "@/lib/server/runtime";
export function getDb() { return env.DB; }
