import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const client = await serverSupabase();
  const code = url.searchParams.get("code");
  if (client && code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(url.searchParams.get("recovery") === "1" ? "/auth?recovery=1" : "/dashboard" + (url.searchParams.get("portal") === "doctor" ? "?portal=doctor" : ""), url.origin));
  }
  return NextResponse.redirect(new URL("/auth?error=confirmation", url.origin));
}
