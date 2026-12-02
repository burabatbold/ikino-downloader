import { useSyncExternalStore } from "react";
import { session } from "../module";
import { isMember, type SessionState } from "../domain/session";

export function useSession(): SessionState {
  return useSyncExternalStore(session.subscribe, session.getState);
}

export function useIsMember(): boolean {
  return isMember(useSession());
}

export function useSignedInUser() {
  const s = useSession();
  return s.kind === "signedIn" ? s.user : null;
}
