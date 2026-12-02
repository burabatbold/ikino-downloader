import { isActive, type AuthUser, type DeviceCard, type Subscription } from "./account";

/** Where the app is in its launch and account lifecycle. The router maps each state to exactly one place. */
export type SessionState =
  | { readonly kind: "restoring" }
  | { readonly kind: "signedOut" }
  /** Another device holds the account; this one may take it over. */
  | { readonly kind: "deviceConflict"; readonly user: AuthUser; readonly holder: DeviceCard }
  /** This browser lost the account to another device, or its session ended. */
  | { readonly kind: "sessionLost"; readonly by: DeviceCard | null }
  | { readonly kind: "signedIn"; readonly user: AuthUser; readonly subscription: Subscription | null };

export const isMember = (s: SessionState, now: Date = new Date()): boolean =>
  s.kind === "signedIn" && s.subscription !== null && isActive(s.subscription, now);

export const Paths = {
  boot: "/boot",
  auth: "/auth",
  otp: "/auth/otp",
  deviceConflict: "/auth/device",
  sessionLost: "/auth/lost",
  home: "/home",
} as const;

export const under = (location: string, path: string) => {
  const p = location.split(/[?#]/)[0] ?? "";
  return p === path || p.startsWith(`${path}/`);
};

/**
 * Pages that only make sense with an account. Everything else (home, browse, search, titles, saved) is open to
 * visitors; watching asks for sign-in inside the player, since the stream is only signed for an account.
 */
export const needsAccount = (location: string) => ["/paywall", "/me", "/notifications"].some((p) => under(location, p));

/**
 * The single place that maps the session state to a location (router.dart `redirectFor`). Null keeps the current
 * location. `resumeTo` is where the visitor goes from boot, or from auth once signed in: home, or the page they were
 * on (or that a deep link asked for).
 */
export function redirectFor(session: SessionState, location: string, resumeTo: string = Paths.home): string | null {
  const inAuth = under(location, Paths.auth);
  switch (session.kind) {
    case "restoring":
      return location === Paths.boot ? null : Paths.boot;
    case "signedOut":
      if (location === Paths.boot) return needsAccount(resumeTo) ? Paths.auth : resumeTo;
      if (location === Paths.deviceConflict || location === Paths.sessionLost || needsAccount(location)) return Paths.auth;
      return null;
    case "deviceConflict":
      return location === Paths.deviceConflict ? null : Paths.deviceConflict;
    case "sessionLost":
      return location === Paths.sessionLost ? null : Paths.sessionLost;
    case "signedIn":
      if (!inAuth && location !== Paths.boot) return null;
      return under(resumeTo, Paths.auth) || under(resumeTo, Paths.boot) ? Paths.home : resumeTo;
  }
}
