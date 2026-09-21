import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase/server";
import NeuroviaApp from "../neurovia-app";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const client = await serverSupabase();
  const result = client ? await client.auth.getUser() : null;
  if (!result?.data.user) redirect("/auth");
  return <NeuroviaApp protectedMode />;
}
