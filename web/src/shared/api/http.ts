import type { PostgrestError } from "@supabase/supabase-js";
import { ApiError, classifyStatus } from "@/shared/lib/errors";
import { supabase, supabaseConfig } from "./supabase";

async function accessToken(forceRefresh = false): Promise<string | null> {
  if (forceRefresh) {
    const { data, error } = await supabase.auth.refreshSession();
    if (error) return null;
    return data.session?.access_token ?? null;
  }
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function post(path: string, body: unknown, token: string | null): Promise<Response> {
  try {
    return await fetch(`${supabaseConfig.url}${path}`, {
      method: "POST",
      headers: {
        apikey: supabaseConfig.anonKey,
        Authorization: `Bearer ${token ?? supabaseConfig.anonKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError({ kind: "offline" });
  }
}

async function codeOf(res: Response): Promise<string | undefined> {
  try {
    const data: unknown = await res.clone().json();
    if (data && typeof data === "object" && "error" in data && typeof data.error === "string") return data.error;
  } catch {
    // not JSON
  }
  return undefined;
}

/**
 * POSTs to an Edge Function or RPC with the user's bearer token. A revoked or early-expired token is refreshed
 * once; `session_ended` is final and skips the retry (SupabaseApi._send).
 */
export async function callFunction<T>(path: string, body: unknown): Promise<T> {
  const token = await accessToken();
  let res = await post(path, body, token);
  if (res.status === 401 && token && (await codeOf(res)) !== "session_ended") {
    const fresh = await accessToken(true);
    if (!fresh) throw new ApiError({ kind: "signInRequired" });
    res = await post(path, body, fresh);
  }
  if (!res.ok) throw new ApiError(classifyStatus(res.status, await codeOf(res)));
  return (await res.json()) as T;
}

export const invoke = <T>(fn: string, body: Record<string, unknown>) => callFunction<T>(`/functions/v1/${fn}`, body);
export const rpc = <T>(fn: string, args: Record<string, unknown> = {}) => callFunction<T>(`/rest/v1/rpc/${fn}`, args);

/** Unwraps a PostgREST result, classifying its failure. */
export function unwrap<T>(result: { data: T | null; error: PostgrestError | null; status: number }): T {
  if (result.error) {
    if (result.status === 0 || /fetch/i.test(result.error.message)) throw new ApiError({ kind: "offline" });
    throw new ApiError(classifyStatus(result.status, result.error.code));
  }
  return result.data as T;
}
