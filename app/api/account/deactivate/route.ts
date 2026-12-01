import { withRuntime, context } from "@/lib/server/runtime";
import { deactivateUserAccount } from "@/lib/server/account-cleanup";

/**
 * POST /api/account/deactivate
 *
 * Pauses the authenticated user's account by removing active care links and
 * live location data and resetting consent_accepted = 0.
 */
export const POST = withRuntime(async (request: Request) => {
  const user = context().user;

  let body: { confirmation?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Handled below
  }

  if (body.confirmation !== "DEACTIVATE_MY_ACCOUNT") {
    return Response.json(
      {
        error: "Confirmation required. Please provide confirmation: 'DEACTIVATE_MY_ACCOUNT' to deactivate your account.",
      },
      { status: 400 }
    );
  }

  await deactivateUserAccount(user.id);

  return Response.json({
    success: true,
    message: "Your account has been deactivated. Sign in again anytime to reactivate it.",
  });
});
