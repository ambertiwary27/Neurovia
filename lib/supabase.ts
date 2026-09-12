import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
let client: SupabaseClient | undefined;
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, key) {
    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) throw new Error("Configure Supabase in .env.local before signing in.");
    client ??= createBrowserClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
    return Reflect.get(client, key, client);
  },
});
