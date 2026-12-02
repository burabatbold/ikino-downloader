import type { Genre, HomeSection, LatestEpisode, Paged, PlayAccess, Show, TitleDetail, TitleKind, Episode } from "./catalog";

/**
 * The public catalog. Listings are plain PostgREST reads; a playable URL comes only from `play`, which checks the
 * subscription and the device and signs a short-lived stream URL.
 */
export interface CatalogRepository {
  homeSections(): Promise<HomeSection[]>;
  latestEpisodes(page: number, freeOnly: boolean): Promise<Paged<LatestEpisode>>;
  browse(kind: TitleKind | null, genreId: string | null, page: number): Promise<Paged<Show>>;
  titleDetail(id: string): Promise<TitleDetail>;
  episode(id: string): Promise<Episode>;
  /** Throws ApiError signInRequired, subscriptionRequired, sessionReplaced, deviceNotClaimed or sessionEnded. */
  play(episodeId: string): Promise<PlayAccess>;
  search(query: string): Promise<Show[]>;
  genres(): Promise<Genre[]>;
}
