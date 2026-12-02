import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !anonKey) throw new Error("VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be set");

export const supabaseConfig = { url: url.replace(/\/+$/, ""), anonKey } as const;

/** The one Supabase client. The session lives in localStorage and refreshes itself. */
export const supabase = createClient(supabaseConfig.url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "bibox.session" },
});
