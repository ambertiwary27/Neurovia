import { Metadata } from "next";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { serverSupabase } from "@/lib/supabase/server";
import NeuroviaApp from "../neurovia-app";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};
export default async function Dashboard() {
  const client = await serverSupabase();
  const sessionResult = client ? await client.auth.getSession() : null;
  const session = sessionResult?.data.session;
  if (!session) {
    const userResult = client ? await client.auth.getUser() : null;
    const cookieStore = await cookies();
    const isDevPreview = process.env.NODE_ENV !== "production" && cookieStore.get("neurovia_dev_preview")?.value === "1";
    if (!userResult?.data.user && !isDevPreview) redirect("/auth");
  }
  return (
    <NeuroviaApp
      protectedMode
      initialToken={session?.access_token || ""}
      initialAuthReady={true}
    />
  );
}
