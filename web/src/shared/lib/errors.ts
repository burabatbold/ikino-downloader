/** Every failure the backend can hand the UI, already classified (api_error.dart). */
export type ApiReason =
  | { kind: "offline" }
  | { kind: "signInRequired" }
  | { kind: "subscriptionRequired" }
  | { kind: "sessionReplaced" }
  | { kind: "deviceNotClaimed" }
  | { kind: "sessionEnded" }
  | { kind: "notPlayable" }
  | { kind: "auth"; failure: AuthFailure }
  | { kind: "server"; status: number; detail?: string };

export type AuthFailure = "invalidCode" | "invalidPhone" | "providerDisabled" | "rateLimited";

export class ApiError extends Error {
  constructor(readonly reason: ApiReason) {
    super(messageOf(reason));
    this.name = "ApiError";
  }
}

const authMessages: Record<AuthFailure, string> = {
  invalidCode: "Код буруу эсвэл хугацаа нь дууссан байна.",
  invalidPhone: "Утасны дугаараа шалгана уу.",
  providerDisabled: "Энэ нэвтрэх арга түр хаалттай байна.",
  rateLimited: "Хэт олон оролдлого. Түр хүлээгээд дахин оролдоно уу.",
};

export function messageOf(reason: ApiReason): string {
  switch (reason.kind) {
    case "offline": return "Интернэт холболтоо шалгана уу.";
    case "signInRequired": return "Нэвтэрч орно уу.";
    case "subscriptionRequired": return "Эрх идэвхжүүлнэ үү.";
    case "sessionReplaced": return "Өөр төхөөрөмж дээр нэвтэрсэн байна.";
    case "deviceNotClaimed": return "Энэ төхөөрөмжөөр үзэхийн тулд баталгаажуулна уу.";
    case "sessionEnded": return "Таны холболт дууссан байна.";
    case "notPlayable": return "Энэ ангийг одоогоор үзэх боломжгүй.";
    case "auth": return authMessages[reason.failure];
    case "server": return `Алдаа гарлаа (${reason.status}). Дахин оролдоно уу.`;
  }
}

/** The backend refused the account, not the request: playback stops and the app routes to the matching screen. */
export function deniesAccess(reason: ApiReason): boolean {
  switch (reason.kind) {
    case "signInRequired":
    case "subscriptionRequired":
    case "sessionReplaced":
    case "deviceNotClaimed":
    case "sessionEnded":
      return true;
    default:
      return false;
  }
}

export function isOffline(error: unknown): boolean {
  return error instanceof ApiError && error.reason.kind === "offline";
}

/** The user-facing line for any thrown value. */
export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Дахин оролдоно уу.";
}

/** Maps a status and the body's `error` code to a reason (SupabaseApi.classify). */
export function classifyStatus(status: number, code: string | undefined): ApiReason {
  if (status === 401) return code === "session_ended" ? { kind: "sessionEnded" } : { kind: "signInRequired" };
  if (status === 402) return { kind: "subscriptionRequired" };
  if (status === 409 && code === "session_replaced") return { kind: "sessionReplaced" };
  if (status === 409 && code === "device_not_claimed") return { kind: "deviceNotClaimed" };
  if (status === 404 || status === 409) return { kind: "notPlayable" };
  return { kind: "server", status, detail: code };
}

/** GoTrue error codes to a reason (AuthRepository._authError). */
export function classifyAuth(status: number | undefined, code: string | undefined, message?: string): ApiReason {
  if (status === undefined || status === 0) return { kind: "offline" };
  switch (code) {
    case "otp_expired":
    case "invalid_credentials":
    case "invalid_grant":
      return { kind: "auth", failure: "invalidCode" };
    case "validation_failed":
    case "sms_send_failed":
    case "phone_exists":
      return { kind: "auth", failure: "invalidPhone" };
    case "phone_provider_disabled":
    case "provider_disabled":
    case "signup_disabled":
    case "otp_disabled":
      return { kind: "auth", failure: "providerDisabled" };
    case "over_request_rate_limit":
    case "over_sms_send_rate_limit":
      return { kind: "auth", failure: "rateLimited" };
  }
  if (status === 429) return { kind: "auth", failure: "rateLimited" };
  return { kind: "server", status, detail: message };
}
