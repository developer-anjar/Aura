import { createClient } from '@supabase/supabase-js';
import { firebaseAuth } from '@/services/firebaseClient';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;

export async function getAccessToken(): Promise<string> {
  const firebaseUser = firebaseAuth?.currentUser;
  if (firebaseUser) {
    return firebaseUser.getIdToken();
  }
  if (!supabase) {
    throw new Error('Supabase authentication is not configured. Set the frontend Supabase environment variables.');
  }
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error('Unable to read the current authentication session.');
  if (!data.session?.access_token) throw new Error('Please sign in again to continue.');
  return data.session.access_token;
}
