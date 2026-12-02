import type { AuthUser, ClaimAnswer, DeviceDescription, MyDevices, Subscription } from "./account";

export interface AuthPort {
  /** The stored session's user, refreshed if needed. Null when signed out. */
  restore(): Promise<AuthUser | null>;
  current(): Promise<AuthUser | null>;
  /** Texts a one-time code to "+97688001234", creating the account on first use. */
  sendCode(phone: string): Promise<void>;
  verify(phone: string, code: string): Promise<AuthUser>;
  updateName(name: string): Promise<AuthUser>;
  /** Ends this session only; the default scope would sign out every device. */
  signOut(): Promise<void>;
  /** Drops the local session without telling the server (it already ended it). */
  forget(): Promise<void>;
  /** Fires when the server revokes the session (a failed refresh). */
  onRevoked(listener: () => void): () => void;
}

export interface DevicePort {
  readonly device: DeviceDescription;
  claim(force: boolean): Promise<ClaimAnswer>;
  /** Call before the auth sign-out, while the token still names this session. */
  end(): Promise<void>;
  myDevices(): Promise<MyDevices>;
}

export interface SubscriptionPort {
  /** Row level security returns only the signed-in user's row. */
  current(): Promise<Subscription | null>;
}

/** My List and progress are kept per account; the session tells the library whose they are. */
export interface LibraryOwner {
  switchOwner(userId: string | null): void;
}
