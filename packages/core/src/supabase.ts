import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createBrowserClient as createSupabaseBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";

// Public/non-sensitive fallback for Vercel build-time compatibility.
// = the collective@zeuglab.com project (evviegqieqdmlxixwwxt).
const DEFAULT_SUPABASE_URL = "https://evviegqieqdmlxixwwxt.supabase.co";

function getEnv(key: string): string | undefined {
  return process.env[key];
}

const supabaseUrl =
  getEnv("NEXT_PUBLIC_SUPABASE_URL") || getEnv("SUPABASE_URL") || DEFAULT_SUPABASE_URL;
// SUPABASE_SECRET_KEY (sb_secret_…) first: the zeuglab project has legacy JWT
// service_role keys disabled, so the JWT var 401s. Leaving SERVICE_ROLE_KEY
// unset there makes this fall through to the secret key.
const supabaseServiceKey =
  getEnv("SUPABASE_SECRET_KEY") || getEnv("SUPABASE_SERVICE_ROLE_KEY") || "";

export type Db = SupabaseClient<Database>;

// A stalled DB/storage call must fail fast rather than hold a serverless
// function open (and billed) until its maxDuration.
const SUPABASE_FETCH_TIMEOUT_MS = 15_000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(SUPABASE_FETCH_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
};

// Server-side Supabase client (service role). Lazy so importing this module in
// a browser bundle is side-effect free — the service key only exists on the
// server, and an eager createClient() there crashes hydration (ZEUG-414).
let _supabaseAdmin: Db | null = null;
export function getSupabaseAdmin(): Db {
  if (!_supabaseAdmin) {
    _supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: { fetch: fetchWithTimeout },
    });
  }
  return _supabaseAdmin;
}

// Browser-side client. MUST reference process.env.NEXT_PUBLIC_* directly so
// Next statically inlines the values into the client bundle (ZEUG-414).
export function createBrowserClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  return createSupabaseBrowserClient(url, anonKey);
}
