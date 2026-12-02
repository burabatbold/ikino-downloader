import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useLibrary } from "@/features/library";
import { devices, displayName, displayPhone, initialOf, isMember, session, useSession, type AuthUser, type Subscription } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { formatDay } from "@/shared/lib/format";
import { CardGroup } from "@/shared/ui/controls";
import { BottomSheet, Dialog } from "@/shared/ui/dialog";
import { Icon, type IconName } from "@/shared/ui/icon";

/** Profile page: identity card, membership card, grouped rows, sign out and the version line. */
export function MePage() {
  const state = useSession();
  const navigate = useNavigate();
  const { saved } = useLibrary();
  const [confirm, setConfirm] = useState(false);
  const user = state.kind === "signedIn" ? state.user : null;
  const subscription = state.kind === "signedIn" && isMember(state) ? state.subscription : null;

  return (
    <main className="mx-auto max-w-[720px] px-4 pb-32 pt-[calc(env(safe-area-inset-top)+8px)] md:pb-24 md:pt-8">
      <div className="mb-3 flex items-center">
        <h1 className="flex-1 text-heading-l md:text-[32px] md:leading-10">My BI Box</h1>
        <Link to="/notifications" aria-label="Notifications" className="p-1 md:hidden">
          <Icon name="bell" size={24} />
        </Link>
      </div>
      <div className="space-y-3">
        {user ? <IdentityCard user={user} member={!!subscription} /> : null}
        <MembershipCard subscription={subscription} />
        <CardGroup className="animate-rise [animation-delay:100ms]">
          <Row icon="saved" title="Saved" subtitle={saved.length === 0 ? "Save your favorite movies and shows" : `${saved.length} titles`} onClick={() => void navigate({ to: "/saved" })} />
          <Row icon="bell" title="Notifications" subtitle="New episodes and plan updates" onClick={() => void navigate({ to: "/notifications" })} />
          <Row icon="shieldCheck" title="Devices & security" subtitle="One account = one device" onClick={() => void navigate({ to: "/me/devices" })} />
          <Row icon="edit" title="Edit profile" onClick={() => void navigate({ to: "/me/edit" })} />
        </CardGroup>
        <CardGroup className="animate-rise [animation-delay:140ms]">
          <Row icon="signOut" title="Sign out" danger chevron={false} onClick={() => setConfirm(true)} />
        </CardGroup>
      </div>
      <p className="mt-4 text-center text-[11px] font-medium text-white/30">BI Box v{__APP_VERSION__}</p>
      <SignOutSheet open={confirm} onOpenChange={setConfirm} />
    </main>
  );
}

function IdentityCard({ user, member }: { user: AuthUser; member: boolean }) {
  const name = displayName(user);
  const phone = displayPhone(user);
  return (
    <Link to="/me/edit" className="flex animate-[pop_450ms_var(--ease-spring-gentle)_both] items-center gap-3.5 rounded-2xl bg-card p-3.5 transition-colors duration-150 hover:bg-[#232326] active:scale-[0.99]">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-[24px] font-extrabold text-black">{initialOf(name)}</span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className="block truncate text-[17px] font-semibold leading-[1.35]">{name}</span>
        {phone && phone !== name ? <span className="block text-[13px] font-medium text-fg-3">+976 {phone}</span> : null}
        {member ? (
          <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-white/14 px-2 py-[3px] text-[11px] font-semibold">
            <Icon name="member" size={12} />
            Member
          </span>
        ) : null}
      </span>
      <Icon name="caretRight" size={20} className="text-white/60" />
    </Link>
  );
}

/** Batubox `SubscriptionCard`: title, remaining line and a white pill. */
function MembershipCard({ subscription }: { subscription: Subscription | null }) {
  const daysLeft = subscription ? Math.floor((subscription.currentPeriodEnd.getTime() - Date.now()) / 86_400_000) : 0;
  return (
    <div className="flex animate-rise items-center gap-3 rounded-2xl bg-card p-4 [animation-delay:60ms]">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-[15px] font-semibold">{subscription ? "Plan active" : "No active plan"}</p>
        <p className="truncate text-caption text-fg-3">
          {subscription ? `${daysLeft} days left · until ${formatDay(subscription.currentPeriodEnd)}` : "Subscribe to watch all movies and shows"}
        </p>
      </div>
      <Link to="/paywall" className="rounded-[10px] bg-white px-3.5 py-2 text-[13px] font-semibold text-black transition-[background-color,transform] duration-150 hover:bg-white/85 active:scale-[0.97]">
        {subscription ? "Renew" : "Subscribe"}
      </Link>
    </div>
  );
}

function Row({ icon, title, subtitle, onClick, danger, chevron = true }: { icon: IconName; title: string; subtitle?: string; onClick: () => void; danger?: boolean; chevron?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex w-full items-center gap-3.5 px-4 py-[15px] text-left transition-colors duration-150 hover:bg-white/5", danger ? "text-danger" : "text-white")}>
      <Icon name={icon} size={24} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-[1.35]">{title}</span>
        {subtitle ? <span className="block truncate text-caption text-fg-3">{subtitle}</span> : null}
      </span>
      {chevron ? <Icon name="caretRight" size={20} className="text-white/60" /> : null}
    </button>
  );
}

/** `SignOutConfirmSheet`, for this browser only. */
function SignOutSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <BottomSheet title="Sign out?" hideTitle className="max-w-[480px] px-5 pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <div className="flex flex-col items-center gap-[18px] pt-4 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-danger/14 text-danger">
            <Icon name="signOut" size={28} />
          </span>
          <div className="space-y-2">
            <p className="text-[18px] font-bold leading-[1.4]">Sign out?</p>
            <p className="text-[13px] leading-[1.4] text-white/65">You will be signed out on this device. An SMS code is required to sign in again.</p>
          </div>
          <span className="rounded-lg bg-white/6 px-2.5 py-1.5 text-[11px] font-medium text-white/60">{devices.device.name} · This device</span>
          <div className="w-full space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await session.signOut();
                setBusy(false);
                onOpenChange(false);
              }}
              className="w-full rounded-xl bg-danger py-3.5 text-[14px] font-semibold transition-[opacity,transform] active:scale-[0.98] disabled:opacity-60"
            >
              Yes, sign out
            </button>
            <button type="button" onClick={() => onOpenChange(false)} className="w-full py-3.5 text-[14px] font-semibold text-white/85">
              Cancel
            </button>
          </div>
        </div>
      </BottomSheet>
    </Dialog>
  );
}
