import type { WatchProgress } from "@/features/library";
import type { Episode } from "./catalog";

/** What the title's primary button plays (play_target.dart). */
export type PlayTarget =
  /** Nothing watched yet, or the last episode was finished: from the top. */
  | { readonly kind: "start"; readonly episode: Episode }
  /** Mid-episode: pick up where the viewer stopped. */
  | { readonly kind: "resume"; readonly episode: Episode; readonly progress: WatchProgress }
  /** The last watched episode was finished and another follows. */
  | { readonly kind: "next"; readonly episode: Episode };

export const playLabel = (t: PlayTarget) => (t.kind === "start" ? "Play" : "Continue");

/** `episodes` in play order; `last` is the title's most recently watched episode, if any. */
export function primaryTarget(episodes: readonly Episode[], last: WatchProgress | null): PlayTarget | null {
  const first = episodes[0];
  if (!first) return null;
  const i = last ? episodes.findIndex((e) => e.id === last.episodeId) : -1;
  if (last && i !== -1) {
    const here = episodes[i]!;
    const after = episodes[i + 1];
    if (last.positionSec / Math.max(last.durationSec, 1) < 0.95) return { kind: "resume", episode: here, progress: last };
    if (after) return { kind: "next", episode: after };
  }
  return { kind: "start", episode: first };
}
