import { episodeOwnName, type Episode, type PlayAccess, type Show } from "@/features/catalog";

/** Where playback of the current episode is (player_screen.dart `_Phase`, plus the pre-play poster). */
export type Phase =
  /** The title page before the viewer presses play. */
  | { readonly kind: "idle" }
  /** The viewer pressed play without an account; streams are only signed for one. */
  | { readonly kind: "signIn" }
  | { readonly kind: "loading" }
  | { readonly kind: "ready"; readonly access: PlayAccess }
  | { readonly kind: "failed"; readonly error: unknown };

/** Seconds the up-next card counts down before the next episode starts. */
export const UP_NEXT_WINDOW = 15;
export const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export const SEEK_STEP = 10;

/** Seconds until the next episode starts while the up-next card shows: 15s into the credits, or at the end. */
export function upNextLeft(episode: Episode, position: number, duration: number): number | null {
  const total = Math.floor(duration);
  if (!(total > 0)) return null;
  const credits = episode.creditsStartSec;
  const deadline = credits !== null && credits < total ? Math.min(credits + UP_NEXT_WINDOW, total) : total;
  const left = deadline - Math.floor(position);
  return left > UP_NEXT_WINDOW ? null : Math.max(left, 0);
}

export function inIntro(episode: Episode, position: number): boolean {
  const { introStartSec: s, introEndSec: e } = episode;
  return s !== null && e !== null && e > s && position >= s && position < e - 1;
}

export function nextOf(episodes: readonly Episode[], current: Episode | null): Episode | null {
  if (!current) return null;
  const i = episodes.findIndex((e) => e.id === current.id);
  return i < 0 ? null : (episodes[i + 1] ?? null);
}

export function previousOf(episodes: readonly Episode[], current: Episode | null): Episode | null {
  if (!current) return null;
  const i = episodes.findIndex((e) => e.id === current.id);
  return i <= 0 ? null : (episodes[i - 1] ?? null);
}

/** "Title · А3 «Name»" for a series, the title for a film. */
export function headline(show: Show | null, e: Episode | null): string {
  const name = show?.name ?? "";
  if (!e || show?.kind !== "series") return name;
  const ownName = episodeOwnName(e);
  const own = ownName ? ` «${ownName}»` : "";
  return name ? `${name} · А${e.number}${own}` : `А${e.number}${own}`;
}

/** "3-р анги · Name", or the film's name. */
export function episodeLabel(show: Show | null, e: Episode): string {
  if (show && show.kind !== "series") return show.name || e.name;
  const own = episodeOwnName(e);
  return `${e.number}-р анги${own ? ` · ${own}` : ""}`;
}
