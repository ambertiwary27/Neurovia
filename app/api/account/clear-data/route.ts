import { withRuntime, context } from "@/lib/server/runtime";
import { clearUserDatabaseData } from "@/lib/server/account-cleanup";

/**
 * POST /api/account/clear-data
 *
 * Clears all saved cognitive, memory, reminder, family, and location data
 * from the database for the authenticated user while keeping their account active.
 */
export const POST = withRuntime(async (request: Request) => {
  const user = context().user;

  let body: { confirmation?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Handled below
  }

  if (body.confirmation !== "CLEAR_MY_DATA") {
    return Response.json(
      {
        error: "Confirmation required. Please provide confirmation: 'CLEAR_MY_DATA' to clear your saved data.",
      },
      { status: 400 }
    );
  }

  await clearUserDatabaseData(user.id);

  return Response.json({
    success: true,
    message: "Your saved database records and uploaded media have been cleared.",
  });
});
