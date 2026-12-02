import { needsAccount, Paths, under } from "../domain/session";

let target: string | null = null;
let browsing: string | null = null;

/**
 * Where signing in comes back to: the last page the visitor was on without a session, or the page a deep link asked
 * for while the session restored.
 */
export const returnTo = {
  remember(href: string) {
    target = href;
    if (!needsAccount(href) && !under(href, Paths.auth)) browsing = href;
  },
  peek: (): string => target ?? Paths.home,
  clear() {
    target = null;
  },
  /** Where closing sign-in goes: back to what they were browsing, never to a page that would ask again. */
  browsing: (): string => browsing ?? Paths.home,
};
