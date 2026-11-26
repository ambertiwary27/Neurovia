export const dynamic = "force-static";

export function GET() {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://neurovia-care.vercel.app"
  ).replace(/\/$/, "");

  const body = [
    "# Replace [SECURITY CONTACT EMAIL] with a real security contact address before making the repository public.",
    "Contact: mailto:[SECURITY CONTACT EMAIL]",
    "Expires: 2027-11-26T00:00:00.000Z",
    "Preferred-Languages: en",
    `Canonical: ${baseUrl}/.well-known/security.txt`,
    "Policy: https://github.com/ambertiwary27/Neurovia/blob/main/SECURITY.md",
    "",
  ].join("\n");

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
