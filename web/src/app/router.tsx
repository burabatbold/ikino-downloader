import type { ReactNode } from "react";
import { createRootRouteWithContext, createRoute, createRouter, redirect } from "@tanstack/react-router";
import { DevicesPage, EditProfilePage, MePage } from "@/features/account";
import { DeviceConflictPage, OtpPage, PhonePage, SessionLostPage } from "@/features/auth";
import { PaywallPage } from "@/features/billing";
import { BrowsePage, HomePage, LatestPage, SavedPage, SearchPage, type TitleKind } from "@/features/catalog";
import { ClipsPage } from "@/features/clips";
import { NotificationsPage } from "@/features/notifications";
import { TitlePage, WatchPage } from "@/features/player";
import { Paths, redirectFor, returnTo, session, type SessionState } from "@/features/session";
import { AppShell } from "./layout/AppShell";
import { NotFound } from "./layout/NotFound";
import { RootLayout } from "./layout/RootLayout";

type RouterContext = { session: { getState(): SessionState } };

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  notFoundComponent: NotFound,
  beforeLoad: ({ context, location }) => {
    const state = context.session.getState();
    const path = location.pathname;
    const page = path !== Paths.boot && path !== "/" && !path.startsWith(Paths.auth);
    // While restoring, any address is the one to come back to, sign-in included; signed out, the pages they browse.
    if ((state.kind === "restoring" && path !== Paths.boot && path !== "/") || (state.kind !== "signedIn" && page)) returnTo.remember(location.href);
    const target = redirectFor(state, path, returnTo.peek());
    if (state.kind === "signedIn" && target) returnTo.clear();
    if (target && target !== path) throw redirect({ href: target, replace: true });
  },
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/home", replace: true });
  },
});

const bootRoute = createRoute({ getParentRoute: () => rootRoute, path: "/boot", component: () => <div className="min-h-dvh bg-black" /> });

const authRoute = createRoute({ getParentRoute: () => rootRoute, path: "/auth", component: PhonePage });
const phoneRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth/phone",
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
});
const otpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth/otp",
  validateSearch: (s: Record<string, unknown>): { phone: string } => ({ phone: typeof s.phone === "string" ? s.phone : "" }),
  component: OtpPage,
});
const deviceRoute = createRoute({ getParentRoute: () => rootRoute, path: "/auth/device", component: DeviceConflictPage });
const lostRoute = createRoute({ getParentRoute: () => rootRoute, path: "/auth/lost", component: SessionLostPage });

const paywallRoute = createRoute({ getParentRoute: () => rootRoute, path: "/paywall", component: PaywallPage });

const shellRoute = createRoute({ getParentRoute: () => rootRoute, id: "shell", component: AppShell });

const shellPage = <P extends string>(path: P, component: () => ReactNode) =>
  createRoute({ getParentRoute: () => shellRoute, path, component });

export type BrowseSearch = { kind?: TitleKind; genre?: string; heading?: string; section?: string };
export type TitleSearch = { ep?: string; play?: boolean };

const browseRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/browse",
  validateSearch: (s: Record<string, unknown>): BrowseSearch => ({
    kind: s.kind === "series" || s.kind === "film" ? s.kind : undefined,
    genre: typeof s.genre === "string" ? s.genre : undefined,
    heading: typeof s.heading === "string" ? s.heading : undefined,
    section: typeof s.section === "string" ? s.section : undefined,
  }),
  component: BrowsePage,
});

const titleRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/title/$id",
  validateSearch: (s: Record<string, unknown>): TitleSearch => ({
    ep: typeof s.ep === "string" ? s.ep : undefined,
    play: s.play === true || s.play === "true" || s.play === 1 ? true : undefined,
  }),
  component: TitlePage,
});

const searchRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/search",
  validateSearch: (s: Record<string, unknown>): { q?: string } => ({ q: typeof s.q === "string" && s.q ? s.q : undefined }),
  component: SearchPage,
});

const watchRoute = createRoute({ getParentRoute: () => shellRoute, path: "/watch/$episodeId", component: WatchPage });

const routeTree = rootRoute.addChildren([
  indexRoute,
  bootRoute,
  authRoute,
  phoneRoute,
  otpRoute,
  deviceRoute,
  lostRoute,
  paywallRoute,
  shellRoute.addChildren([
    shellPage("/home", HomePage),
    shellPage("/clips", ClipsPage),
    shellPage("/latest", LatestPage),
    shellPage("/saved", SavedPage),
    shellPage("/me", MePage),
    shellPage("/me/devices", DevicesPage),
    shellPage("/me/edit", EditProfilePage),
    searchRoute,
    shellPage("/notifications", NotificationsPage),
    browseRoute,
    titleRoute,
    watchRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  context: { session },
  scrollRestoration: true,
  defaultPreload: "intent",
});

// The session decides where the visitor may be; re-run the guard whenever it moves.
session.subscribe(() => void router.invalidate());

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
