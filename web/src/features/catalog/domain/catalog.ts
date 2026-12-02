export type TitleKind = "series" | "film";

export const parseKind = (raw: unknown): TitleKind => (raw === "film" ? "film" : "series");

export type Genre = { readonly id: string; readonly name: string };

export type Show = {
  readonly id: string;
  readonly name: string;
  readonly kind: TitleKind;
  readonly synopsis: string;
  readonly posterUrl: string | null;
  readonly backdropUrl: string | null;
  readonly logoUrl: string | null;
  readonly ageLimit: string | null;
  readonly year: number | null;
  /** Only series carry a count. */
  readonly episodeCount: number | null;
  readonly genres: readonly Genre[];
  readonly rating: number | null;
  readonly badge: "new_season" | "new_episode" | null;
  readonly episodeCode: string | null;
  readonly episodeAirDate: string | null;
};

/** The widest artwork available, for hero and landscape slots. */
export const wideArt = (s: Show) => s.backdropUrl ?? s.posterUrl;
export const isSeries = (s: Show) => s.kind === "series";

/**
 * How a title plays. Films are full-length and widescreen: a theatre player that fills the window. Series are
 * vertical short dramas: the 9:16 reel with swipe between episodes.
 */
export type PlayerFormat = "cinema" | "reel";
export const formatOf = (_s: Show): PlayerFormat => "cinema";

export type Season = {
  readonly number: number;
  readonly name: string;
  readonly episodeCount: number;
};

export type Episode = {
  readonly id: string;
  readonly titleId: string;
  readonly number: number;
  readonly season: number;
  readonly name: string;
  readonly synopsis: string;
  readonly thumbUrl: string | null;
  readonly durationSec: number | null;
  readonly introStartSec: number | null;
  readonly introEndSec: number | null;
  readonly creditsStartSec: number | null;
  /** Watchable without a subscription. */
  readonly isFree: boolean;
};

export const hasIntro = (e: Episode) => e.introStartSec !== null && e.introEndSec !== null && e.introEndSec > e.introStartSec;

export type HomeSection = { readonly id: string; readonly name: string; readonly titles: readonly Show[] };

/** An episode in the "new episodes" feed, with the title it belongs to. */
export type LatestEpisode = { readonly episode: Episode; readonly title: Show };

export type CastMember = {
  readonly id: string;
  readonly name: string;
  readonly character: string;
  readonly avatarUrl: string | null;
};

export type TitleDetail = {
  readonly title: Show;
  readonly related: readonly Show[];
  /** Play order: a film's single feature, or every episode of a series. */
  readonly episodes: readonly Episode[];
  readonly seasons: readonly Season[];
  readonly cast: readonly CastMember[];
  readonly trailerId: string | null;
};

export type Paged<T> = { readonly items: readonly T[]; readonly page: number; readonly hasMore: boolean };

export type SubtitleTrack = { readonly lang: string; readonly label: string; readonly url: string; readonly isDefault: boolean };

/** A signed, short-lived stream from the `play` Edge Function. */
export type PlayAccess = { readonly streamUrl: string; readonly subtitles: readonly SubtitleTrack[] };

export const episodeNumberLabel = (n: number) => `Episode ${n}`;

/** The episode's own name, or null when the catalog only repeats the number or left it blank. */
export function episodeOwnName(e: Episode): string | null {
  const name = e.name.trim();
  return !name || name === episodeNumberLabel(e.number) ? null : name;
}

/** "3. Name" or "Episode 3". */
export function episodeTitle(e: Episode): string {
  const own = episodeOwnName(e);
  return own ? `${e.number}. ${own}` : episodeNumberLabel(e.number);
}

export function metaLine(s: Show): string {
  return [s.genres[0]?.name, s.kind === "series" ? "Series" : "Movie"].filter(Boolean).join(" ｜ ");
}

/** Age pill text: "13+". */
export function ageLabel(s: Show): string | null {
  const age = s.ageLimit?.trim();
  if (!age) return null;
  return age.endsWith("+") ? age : `${age}+`;
}

/** Locked for this viewer: paid and not a member. */
export const isLocked = (e: Episode, member: boolean) => !e.isFree && !member;
