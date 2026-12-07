/**
 * Supabase is intentionally disconnected in the frontend-only demo.
 */
export const isSupabaseConfigured = false;
export const supabase: { auth: never } | null = null;

export async function getAccessToken(): Promise<string> {
  throw new Error('Authentication is disabled in AURA local demo mode.');
}
