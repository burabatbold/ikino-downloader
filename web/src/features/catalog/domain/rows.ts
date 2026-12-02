import { parseKind, type Episode, type Genre, type Show } from "./catalog";

type Row = Record<string, unknown>;

const s = (v: unknown): string | null => (typeof v === "string" ? v : null);
const n = (v: unknown): number | null => (typeof v === "number" ? v : null);

/** A `titles` row (with title_genres and episodes(count)) as a Show (catalog.dart `Show.fromJson`). */
export function parseShow(j: Row): Show {
  const kind = parseKind(j.kind);
  const links = Array.isArray(j.title_genres) ? (j.title_genres as Row[]) : [];
  const counts = Array.isArray(j.episodes) ? (j.episodes as Row[]) : [];
  return {
    id: String(j.id),
    name: s(j.name) ?? "",
    kind,
    synopsis: s(j.description) ?? "",
    posterUrl: s(j.poster_url),
    backdropUrl: s(j.backdrop_url),
    logoUrl: s(j.logo_url),
    ageLimit: s(j.age_limit),
    year: n(j.year),
    episodeCount: kind === "series" && counts[0] ? n(counts[0].count) : null,
    genres: links.flatMap((l) => (l.genres ? [parseGenre(l.genres as Row)] : [])),
    rating: n(j.rating),
    badge: null,
    episodeCode: null,
    episodeAirDate: null,
  };
}

export const parseGenre = (j: Row): Genre => ({ id: String(j.id), name: String(j.name) });

export function parseEpisode(j: Row): Episode {
  return {
    id: String(j.id),
    titleId: String(j.title_id),
    number: n(j.number) ?? 0,
    season: n(j.season) ?? 1,
    name: s(j.name) ?? "",
    synopsis: s(j.description) ?? "",
    thumbUrl: s(j.thumb_url),
    durationSec: n(j.duration_sec),
    introStartSec: n(j.intro_start_sec),
    introEndSec: n(j.intro_end_sec),
    creditsStartSec: n(j.credits_start_sec),
    isFree: j.is_free === true,
  };
}
