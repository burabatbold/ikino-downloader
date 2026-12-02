import { Link, Outlet, useMatchRoute, useRouterState } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { requestSignIn } from "@/features/auth";
import { useSignedInUser } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { useIsDesktop, useScrolledPast } from "@/shared/lib/hooks";
import { Wordmark } from "@/shared/ui/brand";
import { Icon, type IconName } from "@/shared/ui/icon";
import { Tooltip } from "@/shared/ui/tooltip";
import { PhoneHeader } from "./PhoneHeader";

type Tab = { to: "/home" | "/clips" | "/latest" | "/saved" | "/me"; label: string; icon: IconName };

/** The five tabs (tab_shell.dart). */
const tabs: readonly Tab[] = [
  { to: "/home", label: "Home", icon: "home" },
  { to: "/clips", label: "Clips", icon: "clips" },
  { to: "/latest", label: "New", icon: "latest" },
  { to: "/saved", label: "Saved", icon: "saved" },
  { to: "/me", label: "Profile", icon: "me" },
];

/**
 * The signed-in frame. Under 768px: the phone layout with the floating glass tab bar on the five tab pages.
 * From 768px: a sticky 80px top bar on every page, clear over the hero and frosted once the page scrolls.
 */
export function AppShell() {
  const desktop = useIsDesktop();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const tabIndex = tabs.findIndex((t) => t.to === pathname);
  const phoneHeader = pathname === "/home" || pathname === "/latest" || pathname === "/saved";
  return (
    <div className="relative min-h-dvh bg-bg">
      {desktop && !pathname.startsWith("/title") ? <TopNav pathname={pathname} /> : !desktop && phoneHeader ? <PhoneHeader overlay={pathname === "/home"} /> : null}
      <Outlet />
      {!desktop && tabIndex >= 0 ? <TabBar index={tabIndex} /> : null}
      {pathname.startsWith("/watch") || pathname === "/clips" || pathname.startsWith("/title") ? null : <BackToTop raised={!desktop && tabIndex >= 0} />}
    </div>
  );
}

/** Links shown inside the floating pill nav — matches movy.sx: English labels, same icon style. */
const pillLinks = [
  { label: "Home", to: "/home", icon: "home" },
  { label: "Movies", to: "/browse", search: { kind: "film", heading: "Movies" }, icon: "film" },
  { label: "Shows", to: "/browse", search: { kind: "series", heading: "Shows" }, icon: "monitor" },
  { label: "New", to: "/latest", icon: "latest" },
] as const;

export function TopNav({ pathname }: { pathname: string }) {
  const scrolled = useScrolledPast(8);
  const user = useSignedInUser();
  const kind = useRouterState({ select: (s) => (s.location.search as { kind?: string }).kind });
  const matchRoute = useMatchRoute();
  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-40"
      style={{ marginBottom: pathname === "/home" ? -96 : 0 }}
    >
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-20 pointer-events-none md:h-24"
        style={{
          background: "linear-gradient(180deg, rgba(15,15,15,0.92) 0%, rgba(15,15,15,0.55) 40%, rgba(15,15,15,0.3) 62%, rgba(15,15,15,0.13) 79%, rgba(15,15,15,0.04) 91%, rgba(15,15,15,0) 100%)",
          opacity: scrolled ? 1 : 0,
          transition: "opacity 0.25s ease",
          transform: "translateZ(0)",
        }}
      />
      <div className="relative flex h-20 items-center justify-between md:h-24" style={{ paddingLeft: 96, paddingRight: 96 }}>
        {/* Logo -- far left at 96px from edge */}
        <Link
          to="/home"
          aria-label="BI Box"
          className="pointer-events-auto flex h-full shrink-0 items-center"
        >
          <span data-pp="logo" className="block" style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.55))" }}>
            <Wordmark size={36} tracking={1.2} />
          </span>
        </Link>

        {/* Right cluster: pill nav only — matches movy.sx */}
        <div className="pointer-events-auto flex items-center gap-3">
          <PillNav pathname={pathname} kind={kind} matchRoute={matchRoute} user={user} />
        </div>
      </div>
    </header>
  );
}

function PillNav({ pathname, kind, matchRoute, user }: { pathname: string; kind: string | undefined; matchRoute: ReturnType<typeof useMatchRoute>; user: ReturnType<typeof useSignedInUser> }) {
  const linksRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState({ x: 0, w: 0 });
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const container = linksRef.current;
    if (!container) return;
    const active = container.querySelector<HTMLElement>("[aria-current='page']");
    if (active) {
      setPill({ x: active.offsetLeft, w: active.offsetWidth });
      setReady(true);
    }
  }, []);

  useEffect(() => {
    measure();
  }, [pathname, kind, measure]);

  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (linksRef.current) ro.observe(linksRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <nav
      aria-label="Main"
      className="flex h-10 items-center rounded-xl border border-white/[0.08] bg-[#181818]"
      style={{ padding: "0px 4px" }}
    >
      <div ref={linksRef} className="relative flex h-10 items-center gap-0.5 whitespace-nowrap">
        <span
          aria-hidden
          className="absolute top-1 h-8 rounded-[8px] bg-[#353535]"
          style={{
            transform: `translateX(${pill.x}px)`,
            width: pill.w,
            opacity: ready ? 1 : 0,
            transition: ready ? "transform 0.25s cubic-bezier(0.22,1,0.36,1), width 0.25s cubic-bezier(0.22,1,0.36,1)" : "none",
          }}
        />
        {pillLinks.map((l) => {
          const active =
            "search" in l ? pathname === "/browse" && kind === l.search.kind : !!matchRoute({ to: l.to, fuzzy: l.to !== "/home" });
          return (
            <Link
              key={l.label}
              to={l.to}
              search={"search" in l ? l.search : undefined}
              aria-current={active ? "page" : undefined}
              data-pp="nav-link"
              className={cn(
                "relative z-[1] inline-flex h-8 items-center gap-1.5 rounded-[8px] px-3 text-[13px] transition-colors duration-200",
                active ? "font-semibold text-white" : "font-medium text-[#b3b3b3] hover:text-white",
              )}
            >
              <Icon name={l.icon} size={14} />
              {l.label}
            </Link>
          );
        })}
      </div>

      <span className="mx-1.5 h-4 w-px shrink-0 bg-white/[0.12]" aria-hidden />

      <Tooltip label="Search">
        <Link
          to="/search"
          aria-label="Search"
          data-pp="nav-icon"
          className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#b3b3b3] transition-colors duration-200 hover:bg-white/[0.06] hover:text-white"
        >
          <Icon name="search" size={16} />
        </Link>
      </Tooltip>

      <div className="relative">
        {user ? (
          <Tooltip label="Profile">
            <Link
              to="/me"
              aria-label="Profile"
              data-pp="nav-avatar"
              className={cn(
                "flex h-8 items-center gap-1 rounded-[8px] px-2 transition-colors duration-200",
                pathname.startsWith("/me") ? "text-white" : "text-[#b3b3b3] hover:text-white",
              )}
            >
              <Icon name="me" size={16} />
              <Icon name="caretRight" size={10} className="rotate-90" />
            </Link>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => requestSignIn()}
            data-pp="nav-avatar"
            className="flex h-8 items-center gap-1 rounded-[8px] px-2 text-[#b3b3b3] transition-colors duration-200 hover:text-white"
          >
            <Icon name="me" size={16} />
            <Icon name="caretRight" size={10} className="rotate-90" />
          </button>
        )}
      </div>
    </nav>
  );
}

/** Batubox's floating glass tab bar (Figma `BottomNavV4`): 340×56, a sliding pill under the active tab. */
function TabBar({ index }: { index: number }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 z-40 flex justify-center animate-[rise_400ms_var(--ease-out)_300ms_both]"
      style={{ bottom: "max(16px, calc(env(safe-area-inset-bottom) + 12px))" }}
    >
      <div className="glass relative h-14 w-[340px] max-w-[calc(100vw-24px)] rounded-[28px] px-[5px] py-1.5 shadow-[0_8px_12px_rgba(0,0,0,0.4)]">
        <span
          aria-hidden
          className="absolute top-1.5 h-11 rounded-[22px] bg-white/18 transition-[translate] duration-[420ms] ease-[var(--ease-spring-gentle)]"
          style={{ width: "calc((100% - 10px) / 5)", left: 5, translate: `${index * 100}% 0` }}
        />
        <ul className="relative grid h-full grid-cols-5">
          {tabs.map((t, i) => {
            const active = i === index;
            return (
              <li key={t.to}>
                <Link
                  to={t.to}
                  aria-current={active ? "page" : undefined}
                  className="group flex h-full flex-col items-center justify-center gap-0.5 rounded-[22px]"
                >
                  <span className={cn("transition-[scale] duration-150", active && "animate-[pop_420ms_var(--ease-spring-bouncy)]")}>
                    <Icon
                      name={t.icon}
                      size={20}
                      weight={active ? "fill" : "regular"}
                      className={cn("transition-colors duration-150", active ? "text-white" : "text-[#b3b3b3]")}
                    />
                  </span>
                  <span className={cn("text-[9px] leading-3 transition-colors duration-150", active ? "font-semibold text-white" : "font-medium text-[#b3b3b3]")}>
                    {t.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

function BackToTop({ raised: _raised }: { raised: boolean }) {
  const shown = useScrolledPast(400);
  return (
    <button
      type="button"
      aria-label="Back to top"
      data-pp="to-top"
      tabIndex={shown ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed right-6 z-40 hidden size-11 place-items-center rounded-full bg-[rgba(20,20,20,0.66)] text-white/80 transition-[opacity,translate] duration-200 ease-[var(--ease-out)] hover:bg-[rgba(20,20,20,0.85)] hover:text-white md:inline-grid",
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-10 opacity-0",
      )}
      style={{ bottom: "calc(env(safe-area-inset-bottom) + 24px)" }}
    >
      <Icon name="toTop" size={18} />
    </button>
  );
}
