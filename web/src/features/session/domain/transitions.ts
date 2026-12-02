import type { AuthUser, ClaimAnswer, Subscription } from "./account";
import type { SessionState } from "./session";

/** Everything that can move the session. Effects (network calls) live in the machine; this is the pure half. */
export type SessionEvent =
  | { type: "noStoredSession" }
  | { type: "claimAnswered"; user: AuthUser; answer: ClaimAnswer; subscription: Subscription | null }
  /** Offline or the function is down: let the person in; playback still asks the server. */
  | { type: "claimUnreachable"; user: AuthUser }
  | { type: "signInRequired" }
  | { type: "replaced" }
  | { type: "membershipRefreshed"; subscription: Subscription | null }
  | { type: "userUpdated"; user: AuthUser }
  | { type: "signedOut" }
  | { type: "lostAcknowledged" };

export function transition(state: SessionState, event: SessionEvent): SessionState {
  switch (event.type) {
    case "noStoredSession":
    case "signInRequired":
    case "signedOut":
      return { kind: "signedOut" };
    case "claimAnswered": {
      const a = event.answer;
      switch (a.status) {
        case "active":
          return { kind: "signedIn", user: event.user, subscription: event.subscription };
        case "conflict":
          return { kind: "deviceConflict", user: event.user, holder: a.holder };
        case "replaced":
          return { kind: "sessionLost", by: a.by };
        case "ended":
          return { kind: "signedOut" };
      }
      break;
    }
    case "claimUnreachable":
      return { kind: "signedIn", user: event.user, subscription: null };
    case "replaced":
      return { kind: "sessionLost", by: null };
    case "membershipRefreshed":
      return state.kind === "signedIn" ? { ...state, subscription: event.subscription } : state;
    case "userUpdated":
      return state.kind === "signedIn" ? { ...state, user: event.user } : state;
    case "lostAcknowledged":
      return state.kind === "sessionLost" ? { kind: "signedOut" } : state;
  }
  return state;
}

/** Claim answers that end the local session: the server already dropped it. */
export const claimEndsSession = (a: ClaimAnswer) => a.status === "replaced" || a.status === "ended";
