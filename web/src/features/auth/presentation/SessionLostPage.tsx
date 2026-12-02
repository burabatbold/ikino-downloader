import { session, useSession } from "@/features/session";
import { formatStamp } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { DeviceTile, NoteBox, StatusHeader } from "./status";

/** "B Signed Out (Other Device)": another device took the account over, or this session ended. */
export function SessionLostPage() {
  const state = useSession();
  const by = state.kind === "sessionLost" ? state.by : null;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-32">
      <div className="flex-1 animate-rise space-y-6">
        <StatusHeader
          icon="signOut"
          tone="danger"
          title="Signed out by another device"
          body="Someone signed in to your account on another device, so this session was ended."
        />
        {by ? <DeviceTile device={by} badge="New" tone="white" detail={formatStamp(by.createdAt ?? by.lastActiveAt)} /> : null}
        <NoteBox icon="shieldWarning" tone="danger">
          If this wasn't you, sign in again and remove that device. An SMS code is required to sign in.
        </NoteBox>
      </div>
      <Button block className="mt-8" onClick={session.acknowledgeLost}>
        Sign in again
      </Button>
    </main>
  );
}
