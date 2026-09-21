import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import NeuroviaApp from "../neurovia-app";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  try {
    const client = await serverSupabase();
    const result = client ? await client.auth.getUser() : null;
    if (result && !result.data?.user) {
      redirect("/auth");
    }
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "digest" in err &&
      typeof (err as { digest?: string }).digest === "string" &&
      (err as { digest: string }).digest.startsWith("NEXT_REDIRECT")
    ) {
      throw err;
    }
    // If server auth verification encounters network timeout/offline, allow client hydration to load from IndexedDB
  }
  return <NeuroviaApp protectedMode />;
}
