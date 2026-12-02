import { AuthError } from "@supabase/supabase-js";
import { ApiError, classifyAuth } from "@/shared/lib/errors";
import { supabase } from "@/shared/api/supabase";
import type { AuthPort } from "../domain/ports";
import { parseUser } from "./parse";

function authFailure(error: unknown): ApiError {
  if (error instanceof AuthError) return new ApiError(classifyAuth(error.status, error.code, error.message));
  return new ApiError({ kind: "offline" });
}

/** Phone OTP sign-in against Supabase GoTrue (auth_repository.dart), with supabase-js keeping the session. */
export const supabaseAuth = {
  async restore() {
    const { data } = await supabase.auth.getSession();
    return data.session ? parseUser(data.session.user) : null;
  },
  async current() {
    const { data } = await supabase.auth.getSession();
    return data.session ? parseUser(data.session.user) : null;
  },
  async sendCode(phone) {
    const { error } = await supabase.auth.signInWithOtp({ phone, options: { shouldCreateUser: true } });
    if (error) throw authFailure(error);
  },
  async verify(phone, code) {
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
    if (error || !data.user) throw authFailure(error);
    return parseUser(data.user);
  },
  async updateName(name) {
    const { data, error } = await supabase.auth.updateUser({ data: { full_name: name } });
    if (error) throw authFailure(error);
    return parseUser(data.user);
  },
  async signOut() {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  },
  async forget() {
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  },
  onRevoked(listener) {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") listener();
    });
    return () => data.subscription.unsubscribe();
  },
} satisfies AuthPort;
