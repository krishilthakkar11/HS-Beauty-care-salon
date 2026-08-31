import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/**
 * Public client — uses the anon key.
 * Safe for reading public data (services, gallery, reviews, etc.)
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Admin client — uses the service_role key.
 * Bypasses RLS. Use ONLY in server-side API routes for admin writes.
 * NEVER import this in client components.
 */
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
