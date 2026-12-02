import { useNavigate } from "@tanstack/react-router";
import { useMemo, type ReactNode } from "react";
import { useHomeSections } from "@/features/catalog";
import { returnTo } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { BackButton } from "@/shared/ui/controls";
import { Icon } from "@/shared/ui/icon";

/**
 * A slightly tilted wall of real BI Box posters under a black fade (cinematic_backdrop.dart). `dimmed` darkens it
 * while typing. Fixed behind a full screen, or `contained` inside a panel. Plain black until the posters arrive.
 */
export function CinematicBackdrop({ dimmed = false, contained = false }: { dimmed?: boolean; contained?: boolean }) {
  const home = useHomeSections();
  const urls = useMemo(() => [...new Set(home.data?.flatMap((s) => s.titles.flatMap((t) => (t.posterUrl ? [t.posterUrl] : []))) ?? [])], [home.data]);
  const columns = contained ? 4 : 7;
  const rows = contained ? 5 : 6;
  return (
    <div aria-hidden className={cn("inset-0 overflow-hidden bg-black", contained ? "absolute" : "fixed")}>
      {urls.length ? (
        <div
          className={cn(
            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] animate-[fade_900ms_var(--ease-out)_both]",
            contained ? "w-[150%]" : "w-[max(150vw,150vh)]",
          )}
        >
          {Array.from({ length: rows }, (_, r) => (
            <div key={r} className={cn("mb-2 flex gap-2", r % 2 === 1 && "-ml-[7%]")}>
              {Array.from({ length: columns + 1 }, (_, c) => {
                const url = urls[(r * (columns + 1) + c) % urls.length];
                return (
                  <img
                    key={c}
                    src={url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[2/3] shrink-0 rounded-lg bg-surface object-cover"
                    style={{ width: `calc((100% - ${(columns - 1) * 8}px) / ${columns})` }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
      <div
        className="absolute inset-0 transition-[background] duration-300"
        style={{ background: `linear-gradient(180deg, rgba(0,0,0,${dimmed ? 0.5 : 0.25}) 0%, rgba(0,0,0,${dimmed ? 0.82 : 0.62}) 55%, #000 100%)` }}
      />
      {contained ? null : <div className="absolute inset-0 hidden bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0.75)_70%)] md:block" />}
    </div>
  );
}

/** The terms line under every sign-in form. */
export function AuthTerms({ className }: { className?: string }) {
  return <p className={cn("text-caption text-white/45", className)}>By continuing, you agree to the Terms of Service and Privacy Policy.</p>;
}

/** What an account opens up, shown beside the sign-in form. */
export function AuthPerks({ className }: { className?: string }) {
  const perks = [
    ["film", "All movies and shows"],
    ["sparkle", "New episodes first"],
    ["monitor", "Watch on any device"],
  ] as const;
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-2", className)}>
      {perks.map(([icon, label]) => (
        <li key={label} className="flex items-center gap-1.5 text-[13px] font-medium text-white/70">
          <Icon name={icon} size={16} className="text-white" />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Leaves sign-in for whatever the visitor was browsing. */
export function useLeaveAuth() {
  const navigate = useNavigate();
  return () => void navigate({ href: returnTo.browsing(), replace: true });
}

/**
 * The full-screen sign-in frame: a top bar (wordmark or back, and close), then the form, bottom-anchored on phones
 * and in a frosted card centred over the poster wall on wide screens.
 */
export function AuthScreen({ children, onBack, dimmed }: { children: ReactNode; onBack?: () => void; dimmed?: boolean }) {
  const leave = useLeaveAuth();
  return (
    <>
      <CinematicBackdrop dimmed={dimmed} />
      <main className="relative flex min-h-dvh flex-col">
        <header className="flex h-[60px] shrink-0 items-center justify-between px-4 pt-safe md:h-20 md:px-(--gutter)">
          {onBack ? <BackButton onClick={onBack} /> : <span />}
          <button
            type="button"
            aria-label="Close"
            onClick={leave}
            className="grid size-11 place-items-center rounded-full border border-white/16 bg-white/10 text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20 active:scale-95 md:size-12"
          >
            <Icon name="close" size={22} />
          </button>
        </header>
        <div className="flex flex-1 flex-col justify-end px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] md:items-center md:justify-center md:px-(--gutter) md:pb-20">
          <div className="w-full animate-rise space-y-6 md:max-w-[460px] md:rounded-[28px] md:border md:border-white/10 md:bg-black/60 md:p-10 md:shadow-[0_24px_80px_rgba(0,0,0,0.6)] md:backdrop-blur-2xl">
            {children}
          </div>
        </div>
      </main>
    </>
  );
}
