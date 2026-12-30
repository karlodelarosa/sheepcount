"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type {
  CirclesAccountRequest,
  CirclesAccountResult,
} from "@/lib/supabase/circles-accounts";
import {
  CirclesAccountError,
  manageCirclesAccount,
} from "@/lib/supabase/circles-provisioning";
import { createClient } from "@/lib/supabase/server";

/** Returns errors as data because Next.js hides thrown messages in production. */
export async function requestCirclesAccount(
  request: CirclesAccountRequest,
): Promise<CirclesAccountResult | { error: string }> {
  // Server actions can be called with anything, whatever the types say.
  const { action, personId } = request ?? {};
  if (
    (action !== "create" && action !== "reset") ||
    typeof personId !== "string"
  ) {
    return { error: "Invalid request." };
  }

  try {
    const caller = await createClient();
    const { data } = await caller.auth.getUser();
    if (!data.user) return { error: "Sign in again to continue." };

    const admin = createAdminClient();
    if (!admin) {
      return {
        error:
          "Circles accounts are not set up yet. Add SUPABASE_SERVICE_ROLE_KEY to SheepCount's server settings.",
      };
    }
    return await manageCirclesAccount(
      { caller, admin, callerId: data.user.id },
      { action, personId },
    );
  } catch (error) {
    if (error instanceof CirclesAccountError) return { error: error.message };
    console.error("Circles account request failed:", error);
    return {
      error: "The Circles account could not be updated. Please try again.",
    };
  }
}
