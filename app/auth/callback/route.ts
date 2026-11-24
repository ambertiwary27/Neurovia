import { NextResponse } from "next/server";
import { serverSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const client = await serverSupabase();
  const code = url.searchParams.get("code");
  const isRecovery =
    url.searchParams.get("recovery") === "1" ||
    url.searchParams.get("type") === "recovery";

  // Check if error was passed directly from provider
  const errorParam = url.searchParams.get("error");
  const errorDesc = url.searchParams.get("error_description");
  if (errorParam || errorDesc) {
    const redirectUrl = new URL("/auth", url.origin);
    if (errorParam) redirectUrl.searchParams.set("error", errorParam);
    if (errorDesc) redirectUrl.searchParams.set("error_description", errorDesc);
    return NextResponse.redirect(redirectUrl);
  }

  if (client && code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(
        new URL(
          isRecovery
            ? "/auth?recovery=1"
            : "/dashboard" + (url.searchParams.get("portal") === "doctor" ? "?portal=doctor" : ""),
          url.origin
        )
      );
    } else {
      const redirectUrl = new URL("/auth", url.origin);
      redirectUrl.searchParams.set("error", "oauth_exchange_failed");
      redirectUrl.searchParams.set("error_description", error.message);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.redirect(new URL("/auth", url.origin));
}
