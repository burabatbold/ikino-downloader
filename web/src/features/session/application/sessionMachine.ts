import { ApiError, type ApiReason } from "@/shared/lib/errors";
import type { AuthUser } from "../domain/account";
import type { AuthPort, DevicePort, LibraryOwner, SubscriptionPort } from "../domain/ports";
import type { SessionState } from "../domain/session";
import { claimEndsSession, transition, type SessionEvent } from "../domain/transitions";

/** The launch and account lifecycle (session_cubit.dart): async effects around the pure `transition`. */
export class SessionMachine {
  private state: SessionState = { kind: "restoring" };
  private readonly listeners = new Set<() => void>();
  /** While an action runs, its own sign-out must not read as a server revocation. */
  private busy = 0;

  constructor(
    private readonly auth: AuthPort,
    private readonly devices: DevicePort,
    private readonly subscriptions: SubscriptionPort,
    private readonly library: LibraryOwner,
  ) {
    auth.onRevoked(() => {
      if (this.busy === 0 && this.state.kind === "signedIn") this.dispatch({ type: "signedOut" });
    });
  }

  readonly getState = (): SessionState => this.state;

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private dispatch(event: SessionEvent) {
    const next = transition(this.state, event);
    if (next === this.state) return;
    this.state = next;
    for (const l of this.listeners) l();
  }

  private async run<T>(work: () => Promise<T>): Promise<T> {
    this.busy++;
    try {
      return await work();
    } finally {
      this.busy--;
    }
  }

  restore = () =>
    this.run(async () => {
      const user = await this.auth.restore();
      this.library.switchOwner(user?.id ?? null);
      if (!user) return this.dispatch({ type: "noStoredSession" });
      await this.claim(user, false);
    });

  /** After a successful OTP verify. */
  signedIn = (user: AuthUser) =>
    this.run(async () => {
      this.library.switchOwner(user.id);
      await this.claim(user, false);
    });

  /** Takes the account over from the device that holds it. */
  takeOver = () =>
    this.run(async () => {
      const s = this.state;
      if (s.kind === "deviceConflict") await this.claim(s.user, true);
    });

  refreshMembership = async () => {
    if (this.state.kind !== "signedIn") return;
    try {
      this.dispatch({ type: "membershipRefreshed", subscription: await this.subscriptions.current() });
    } catch {
      // Keep what we had; the paywall re-checks on the server anyway.
    }
  };

  userUpdated = (user: AuthUser) => this.dispatch({ type: "userUpdated", user });

  /** Routes an access error from playback to the matching screen. */
  accessDenied = (reason: ApiReason) =>
    this.run(async () => {
      switch (reason.kind) {
        case "sessionReplaced":
          await this.auth.forget();
          return this.dispatch({ type: "replaced" });
        case "sessionEnded":
        case "signInRequired":
          await this.auth.forget();
          return this.dispatch({ type: "signInRequired" });
        case "deviceNotClaimed": {
          const user = await this.auth.current();
          if (user) await this.claim(user, false);
          return;
        }
        default:
          return;
      }
    });

  signOut = () =>
    this.run(async () => {
      await this.devices.end().catch(() => undefined);
      await this.auth.signOut();
      this.library.switchOwner(null);
      this.dispatch({ type: "signedOut" });
    });

  /** From the "signed out elsewhere" screen back to sign-in. */
  acknowledgeLost = () => this.dispatch({ type: "lostAcknowledged" });

  private async claim(user: AuthUser, force: boolean) {
    try {
      const answer = await this.devices.claim(force);
      if (claimEndsSession(answer)) await this.auth.forget();
      const subscription = answer.status === "active" ? await this.subscriptions.current().catch(() => null) : null;
      this.dispatch({ type: "claimAnswered", user, answer, subscription });
    } catch (e) {
      if (e instanceof ApiError && e.reason.kind === "signInRequired") {
        await this.auth.forget();
        this.dispatch({ type: "signInRequired" });
      } else {
        this.dispatch({ type: "claimUnreachable", user });
      }
    }
  }
}
