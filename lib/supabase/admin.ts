import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Holds the secret key, which bypasses row level security. Check the caller's
 * permissions before using it. Returns null when the key is not configured.
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
