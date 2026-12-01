import { withRuntime, context } from "@/lib/server/runtime";
import { deleteUserAccount } from "@/lib/server/account-cleanup";

/**
 * POST /api/account/delete
 *
 * Implements the "Right to Erasure" (DPDP Act 2023 / GDPR).
 * Requires authenticated user session and explicit confirmation.
 * Purges all patient data, cognitive history, media objects, and active subscriptions.
 * Anonymizes financial payment records by setting user_id = NULL for statutory tax records.
 */
export const POST = withRuntime(async (request: Request) => {
  const user = context().user;

  let body: { confirmation?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Empty body handled below
  }

  if (body.confirmation !== "DELETE_MY_ACCOUNT") {
    return Response.json(
      {
        error: "Confirmation required. Please provide confirmation: 'DELETE_MY_ACCOUNT' to execute permanent deletion.",
      },
      { status: 400 }
    );
  }

  // Verify recent re-authentication (last sign-in within 30 minutes)
  if (user.last_sign_in_at) {
    const lastSignInMs = new Date(user.last_sign_in_at).getTime();
    const elapsedMinutes = (Date.now() - lastSignInMs) / (1000 * 60);
    if (elapsedMinutes > 30) {
      return Response.json(
        {
          error: "Verification required. For patient privacy, please log out and sign in again before deleting your account.",
        },
        { status: 403 }
      );
    }
  }

  await deleteUserAccount(user.id);

  return Response.json({
    success: true,
    message: "Your account and all associated patient records have been permanently erased.",
  });
});
