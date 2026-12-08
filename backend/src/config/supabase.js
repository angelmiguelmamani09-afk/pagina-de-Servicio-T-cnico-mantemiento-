import { createClient } from "@supabase/supabase-js";
import { env } from "./env.js";

let supabaseClient = null;

export function getSupabaseStorage() {
  if (!env.supabaseUrl || !env.supabaseSecretKey) {
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(
      env.supabaseUrl,
      env.supabaseSecretKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
          detectSessionInUrl: false
        }
      }
    );
  }

  return {
    client: supabaseClient,
    bucket: env.supabaseStorageBucket
  };
}
