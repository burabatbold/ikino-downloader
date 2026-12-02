import type { User } from "@supabase/supabase-js";
import type { AuthUser, ClaimAnswer, DeviceCard, DevicePlatform, DeviceStatus, MyDevices, Subscription } from "../domain/account";

type Json = Record<string, unknown>;

const str = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s : null;
};
const date = (v: unknown): Date | null => {
  if (typeof v !== "string") return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

export function parseUser(u: User): AuthUser {
  const meta = (u.user_metadata ?? {}) as Json;
  return {
    id: u.id,
    email: str(u.email),
    phone: str(u.phone),
    name: str(meta.full_name) ?? str(meta.name),
    createdAt: date(u.created_at),
  };
}

const platforms: readonly DevicePlatform[] = ["ios", "android", "web"];
const statuses: readonly DeviceStatus[] = ["active", "signed_out", "replaced"];

export function parseDevice(j: Json): DeviceCard {
  const platform = platforms.find((p) => p === j.platform) ?? "unknown";
  return {
    id: String(j.id),
    deviceName: typeof j.device_name === "string" ? j.device_name : "",
    platform,
    osVersion: typeof j.os_version === "string" ? j.os_version : "",
    appVersion: typeof j.app_version === "string" ? j.app_version : "",
    status: statuses.find((s) => s === j.status) ?? "active",
    createdAt: date(j.created_at),
    lastActiveAt: date(j.last_active_at) ?? new Date(),
    endedAt: date(j.ended_at),
  };
}

export function parseClaim(j: Json): ClaimAnswer {
  switch (j.status) {
    case "active":
      return { status: "active" };
    case "conflict":
      return { status: "conflict", holder: parseDevice(j.active as Json) };
    case "replaced":
      return { status: "replaced", by: j.replaced_by ? parseDevice(j.replaced_by as Json) : null };
    case "ended":
      return { status: "ended" };
    default:
      throw new Error(`claim-device status ${String(j.status)}`);
  }
}

export function parseMyDevices(j: Json): MyDevices {
  return {
    current: j.current ? parseDevice(j.current as Json) : null,
    history: Array.isArray(j.history) ? (j.history as Json[]).map(parseDevice) : [],
  };
}

export function parseSubscription(j: Json): Subscription {
  return { planId: String(j.plan_id), currentPeriodEnd: new Date(String(j.current_period_end)) };
}
