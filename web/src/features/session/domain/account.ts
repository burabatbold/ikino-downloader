export type AuthUser = {
  readonly id: string;
  readonly email: string | null;
  /** E.164 without the plus, as Supabase stores it: "97688001234". */
  readonly phone: string | null;
  readonly name: string | null;
  readonly createdAt: Date | null;
};

/** "8800 1234" for a Mongolian number, otherwise the raw value. */
export function displayPhone(user: AuthUser): string | null {
  const p = user.phone;
  if (!p) return null;
  const local = p.startsWith("976") ? p.slice(3) : p;
  return local.length === 8 ? `${local.slice(0, 4)} ${local.slice(4)}` : local;
}

export const displayName = (user: AuthUser): string => user.name ?? displayPhone(user) ?? user.email ?? "BI Box";

/** The first letter of the display name, for avatars. */
export const initialOf = (name: string): string => (Array.from(name.trim())[0] ?? "B").toUpperCase();

export type Subscription = { readonly planId: string; readonly currentPeriodEnd: Date };

export const isActive = (s: Subscription, now: Date = new Date()) => s.currentPeriodEnd.getTime() > now.getTime();

export type DevicePlatform = "ios" | "android" | "web" | "unknown";
export type DeviceStatus = "active" | "signed_out" | "replaced";

export type DeviceCard = {
  readonly id: string;
  readonly deviceName: string;
  readonly platform: DevicePlatform;
  readonly osVersion: string;
  readonly appVersion: string;
  readonly status: DeviceStatus;
  readonly createdAt: Date | null;
  readonly lastActiveAt: Date;
  readonly endedAt: Date | null;
};

/** What `claim-device` says about this browser and the account. */
export type ClaimAnswer =
  | { readonly status: "active" }
  | { readonly status: "conflict"; readonly holder: DeviceCard }
  | { readonly status: "replaced"; readonly by: DeviceCard | null }
  | { readonly status: "ended" };

export type MyDevices = { readonly current: DeviceCard | null; readonly history: readonly DeviceCard[] };

/** How this install describes itself to `claim-device`. */
export type DeviceDescription = {
  readonly id: string;
  readonly name: string;
  readonly platform: DevicePlatform;
  readonly osVersion: string;
  readonly appVersion: string;
};

const osNames: Record<DevicePlatform, string> = { ios: "iOS", android: "Android", web: "Web", unknown: "" };

/** "iOS 18.1 · BI Box 1.0.0" (device_card.dart). */
export function platformLine(d: DeviceCard): string {
  const os = osNames[d.platform];
  const parts: string[] = [];
  if (os || d.osVersion) parts.push(d.osVersion.startsWith(os) ? d.osVersion : `${os} ${d.osVersion}`.trim());
  if (d.appVersion) parts.push(`BI Box ${d.appVersion}`);
  return parts.join(" · ");
}

export const deviceLabel = (d: DeviceCard) => d.deviceName || "Төхөөрөмж";
