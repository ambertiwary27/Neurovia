import { createClient, type User } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";

/**
 * Extracts and verifies the authenticated user from either:
 * 1. Authorization: Bearer <token>
 * 2. Supabase auth cookies in the request
 */
export async function getAuthenticatedUser(request: Request): Promise<{ user: User | null; token?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return { user: null };
  }

  // 1. Try Bearer token
  const authHeader = request.headers.get("authorization");
  const bearerMatch = authHeader?.match(/^Bearer (.+)$/i);
  if (bearerMatch?.[1]) {
    const token = bearerMatch[1];
    const client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error } = await client.auth.getUser(token);
    if (!error && user) {
      return { user, token };
    }
  }

  // 2. Try Cookie session
  try {
    const cookieHeader = request.headers.get("cookie") || "";
    const cookieMap = new Map<string, string>();
    cookieHeader.split(";").forEach((pair) => {
      const [k, ...v] = pair.trim().split("=");
      if (k) cookieMap.set(k, decodeURIComponent(v.join("=")));
    });

    const client = createServerClient(url, key, {
      cookies: {
        getAll: () => Array.from(cookieMap.entries()).map(([name, value]) => ({ name, value })),
        setAll: () => {},
      },
    });

    const { data: { user }, error } = await client.auth.getUser();
    if (!error && user) {
      return { user };
    }
  } catch {
    // ignore cookie parsing issues
  }

  return { user: null };
}
