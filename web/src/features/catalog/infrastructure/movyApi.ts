import { ApiError } from "@/shared/lib/errors";
import type { CastMember, Episode, Genre, HomeSection, Paged, PlayAccess, Season, Show, TitleDetail, TitleKind } from "../domain/catalog";

const MOVY_IMG = "https://www.movy.sx";

interface MovyMovie {
  id: number;
  image: string | null;
  background: string | null;
  poster: string | null;
  description: string | null;
  slug: string;
  title: string;
  genre_ids: number[];
  rating: number;
  release_date: string | null;
  mediaType: string;
  billboard?: {
    logoUrl?: string;
    trailerKey?: string;
    genre_names?: string[];
  };
  rank?: number;
  episodeCode?: string;
  episodeAirDate?: string;
}

interface MovySection {
  name: string;
  movies: MovyMovie[];
}

interface MovyPageProps {
  trendingSections: MovySection[];
  defaultSections: MovySection[];
  streamingSections: MovySection[];
  upcomingTv: MovyMovie[];
  recent4k: MovyMovie[];
}

const GENRE_MAP: Record<number, string> = {
  28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
  99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
  27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Science Fiction",
  10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
  10759: "Action & Adventure", 10762: "Kids", 10763: "News", 10764: "Reality",
  10765: "Sci-Fi & Fantasy", 10766: "Soap", 10767: "Talk", 10768: "War & Politics",
};

const GENRE_SLUG: Record<string, string> = {
  "28": "action", "12": "adventure", "16": "animation", "35": "comedy", "80": "crime",
  "99": "documentary", "18": "drama", "10751": "family", "14": "fantasy", "36": "history",
  "27": "horror", "10402": "music", "9648": "mystery", "10749": "romance", "878": "scifi",
  "53": "thriller", "10752": "war", "37": "western",
};

function badgeFromEpisodeCode(code: string | undefined): "new_season" | "new_episode" | null {
  if (!code) return null;
  const m = code.match(/S(\d+)\.E(\d+)/i);
  if (!m) return null;
  const season = Number(m[1]);
  const episode = Number(m[2]);
  if (season === 1) return "new_season";
  if (episode === 1) return "new_season";
  return "new_episode";
}

const typeHint = new Map<string, "movie" | "tv">();

function toShow(m: MovyMovie, forceBadge?: "new_season" | "new_episode" | null): Show {
  const genreNames = m.billboard?.genre_names ?? m.genre_ids.map((id) => GENRE_MAP[id]).filter(Boolean) as string[];
  const genres: Genre[] = genreNames.map((name, i) => ({
    id: String(m.genre_ids[i] ?? i),
    name,
  }));

  typeHint.set(String(m.id), m.mediaType === "movie" ? "movie" : "tv");

  return {
    id: String(m.id),
    name: m.title,
    kind: m.mediaType === "movie" ? "film" : "series",
    synopsis: m.description ?? "",
    posterUrl: m.poster ? `${MOVY_IMG}${m.poster}` : null,
    backdropUrl: m.image ? `${MOVY_IMG}${m.image}` : null,
    logoUrl: m.billboard?.logoUrl ? `${MOVY_IMG}${m.billboard.logoUrl}` : null,
    ageLimit: null,
    year: m.release_date ? new Date(m.release_date).getFullYear() : null,
    episodeCount: null,
    genres,
    rating: m.rating || null,
    badge: forceBadge !== undefined ? forceBadge : badgeFromEpisodeCode(m.episodeCode),
    episodeCode: m.episodeCode ?? null,
    episodeAirDate: m.episodeAirDate ?? null,
  };
}

function toSection(name: string, movies: MovyMovie[]): HomeSection {
  return {
    id: name,
    name: sectionLabel(name),
    titles: movies.map((m) => toShow(m)),
  };
}

const SECTION_LABELS: Record<string, string> = {
  popularMovies: "Popular Movies",
  popularShowTV: "Popular TV Shows",
  trending: "Trending This Week",
  top_rated: "Top rated",
  topratedmovie: "Top Rated Movies",
  topratedtv: "Top Rated TV Shows",
};

function sectionLabel(key: string): string {
  return SECTION_LABELS[key] ?? key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
}

function streamingLabel(key: string): string {
  const map: Record<string, string> = {
    netflix: "Only on Netflix",
    primevideo: "Amazon Prime Video",
    hbomax: "HBO Max",
    disney: "Disney+",
    appletv: "Apple TV+",
    paramount: "Paramount+",
    hulu: "Hulu",
  };
  return map[key] ?? key;
}

interface MovySeason {
  season_number: number;
  episode_count: number;
  name: string;
  id: number;
}

interface MovyDetail {
  mediaType: string;
  background: string | null;
  logo: string | null;
  tmdbId: number;
  imdbId: string | null;
  duration: number | null;
  title: string;
  desc: string | null;
  poster: string | null;
  year: number | null;
  release_date: string | null;
  score: number | null;
  certification: string | null;
  categories: string[];
  actors: { id: number; name: string; avatar: string | null; label: string }[];
  directors: string[];
  trailerId: string | null;
  recommendations: MovyMovie[];
  similar: MovyMovie[];
  seasons?: MovySeason[];
}

interface MovyBrowseItem {
  id: number;
  title: string;
  poster: string | null;
  slug: string;
  image: string | null;
  genre_ids: number[];
  rating: number;
  release_date: string | null;
  mediaType: string;
}

function browseItemToShow(m: MovyBrowseItem): Show {
  const genres: Genre[] = m.genre_ids
    .map((gid) => ({ id: String(gid), name: GENRE_MAP[gid] ?? "" }))
    .filter((g) => g.name);
  typeHint.set(String(m.id), m.mediaType === "movie" ? "movie" : "tv");
  return {
    id: String(m.id),
    name: m.title,
    kind: m.mediaType === "movie" ? "film" : "series",
    synopsis: "",
    posterUrl: m.poster ? `${MOVY_IMG}${m.poster}` : null,
    backdropUrl: m.image ? `${MOVY_IMG}${m.image}` : null,
    logoUrl: null,
    ageLimit: null,
    year: m.release_date ? new Date(m.release_date).getFullYear() : null,
    episodeCount: null,
    genres,
    rating: m.rating || null,
    badge: null,
    episodeCode: null,
    episodeAirDate: null,
  };
}

const GENRE_NAME_TO_ID: Record<string, string> = Object.fromEntries(
  Object.entries(GENRE_MAP).map(([id, name]) => [name.toLowerCase(), id]),
);

function detailToShow(d: MovyDetail): Show {
  const genres: Genre[] = d.categories.map((name) => ({
    id: GENRE_NAME_TO_ID[name.toLowerCase()] ?? name,
    name,
  }));
  return {
    id: String(d.tmdbId),
    name: d.title,
    kind: d.mediaType === "movie" ? "film" : "series",
    synopsis: d.desc ?? "",
    posterUrl: d.poster ? `${MOVY_IMG}${d.poster}` : null,
    backdropUrl: d.background ? `${MOVY_IMG}${d.background}` : null,
    logoUrl: d.logo ? `${MOVY_IMG}${d.logo}` : null,
    ageLimit: d.certification,
    year: d.year,
    episodeCount: null,
    genres,
    rating: d.score,
    badge: null,
    episodeCode: null,
    episodeAirDate: null,
  };
}

function detailToTitleDetail(d: MovyDetail): TitleDetail {
  const show = detailToShow(d);
  const episodes: Episode[] = [];
  const seasons: Season[] = [];
  if (d.mediaType === "movie") {
    episodes.push({
      id: show.id,
      titleId: show.id,
      number: 1,
      season: 1,
      name: show.name,
      synopsis: show.synopsis,
      thumbUrl: show.backdropUrl,
      durationSec: d.duration ? d.duration * 60 : null,
      introStartSec: null,
      introEndSec: null,
      creditsStartSec: null,
      isFree: true,
    });
  } else if (d.seasons?.length) {
    for (const s of d.seasons) {
      seasons.push({ number: s.season_number, name: s.name || `Season ${s.season_number}`, episodeCount: s.episode_count });
      for (let ep = 1; ep <= s.episode_count; ep++) {
        episodes.push({
          id: `${show.id}-s${s.season_number}e${ep}`,
          titleId: show.id,
          number: ep,
          season: s.season_number,
          name: `Episode ${ep}`,
          synopsis: "",
          thumbUrl: show.backdropUrl,
          durationSec: null,
          introStartSec: null,
          introEndSec: null,
          creditsStartSec: null,
          isFree: true,
        });
      }
    }
  } else if (d.mediaType === "tv") {
    seasons.push({ number: 1, name: "Season 1", episodeCount: 1 });
    episodes.push({
      id: `${show.id}-s1e1`,
      titleId: show.id,
      number: 1,
      season: 1,
      name: "Episode 1",
      synopsis: "",
      thumbUrl: show.backdropUrl,
      durationSec: null,
      introStartSec: null,
      introEndSec: null,
      creditsStartSec: null,
      isFree: true,
    });
  }
  const totalEpisodes = episodes.length;
  const showWithCount: Show = { ...show, episodeCount: totalEpisodes > 1 ? totalEpisodes : show.episodeCount };
  const related = [...d.recommendations, ...d.similar]
    .filter((m, i, arr) => arr.findIndex((o) => o.id === m.id) === i)
    .slice(0, 12)
    .map((m) => toShow(m, null));
  const cast: CastMember[] = d.actors.map((a) => ({
    id: String(a.id),
    name: a.name,
    character: a.label,
    avatarUrl: a.avatar ? `${MOVY_IMG}${a.avatar}` : null,
  }));
  return { title: showWithCount, related, episodes, seasons, cast, trailerId: d.trailerId ?? null };
}

function parseNextData<T>(html: string): T {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match?.[1]) throw new Error("Failed to parse movy.sx data");
  return JSON.parse(match[1]) as T;
}

let cachedSections: HomeSection[] | null = null;
let cacheTime = 0;
const CACHE_TTL = 5 * 60_000;

export async function fetchMovyHome(): Promise<HomeSection[]> {
  if (cachedSections && Date.now() - cacheTime < CACHE_TTL) return cachedSections;

  const html = await fetch("/movy-api/").then((r) => r.text());
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match?.[1]) throw new Error("Failed to parse movy.sx data");

  const data = JSON.parse(match[1]);
  const pp: MovyPageProps = data.props.pageProps;

  const sections: HomeSection[] = [];

  // 1. First trending section (popularMovies) feeds the hero + Top 10 rail
  if (pp.trendingSections[0]) {
    sections.push(toSection(pp.trendingSections[0].name, pp.trendingSections[0].movies));
  }

  // 2. Current & upcoming TV shows (with New season/New episode badges)
  if (pp.upcomingTv?.length) {
    sections.push({
      id: "upcomingTv",
      name: "Current & upcoming TV shows",
      titles: pp.upcomingTv.map((m) => toShow(m)),
    });
  }

  // 3. Trending This Week
  const trending = pp.defaultSections.find((s) => s.name === "trending");
  if (trending) sections.push(toSection(trending.name, trending.movies));

  // 4. Streaming platform sections (Only on Netflix, etc.)
  for (const s of pp.streamingSections) {
    if (s.movies?.length) {
      sections.push({
        id: `streaming-${s.name}`,
        name: streamingLabel(s.name),
        titles: s.movies.map((m) => toShow(m, null)),
      });
    }
  }

  // 5. Recently added in 4K (with New season/New episode badges for TV shows)
  if (pp.recent4k?.length) {
    sections.push({
      id: "recent4k",
      name: "Recently added in 4K",
      titles: pp.recent4k.map((m) =>
        toShow(m, m.mediaType === "tv" ? "new_season" : null),
      ),
    });
  }

  // 6. Top rated (combined from topratedmovie + topratedtv, interleaved)
  const topRated = pp.defaultSections.find((s) => s.name === "top_rated");
  if (topRated && topRated.movies.length > 0) {
    sections.push(toSection(topRated.name, topRated.movies));
  } else {
    const trm = pp.defaultSections.find((s) => s.name === "topratedmovie");
    const trt = pp.defaultSections.find((s) => s.name === "topratedtv");
    const merged: MovyMovie[] = [];
    const a = trm?.movies ?? [];
    const b = trt?.movies ?? [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      if (i < a.length) merged.push(a[i]!);
      if (i < b.length) merged.push(b[i]!);
    }
    if (merged.length) sections.push(toSection("top_rated", merged));
  }

  cachedSections = sections;
  cacheTime = Date.now();
  return sections;
}

interface DiscoverResult {
  results: Array<{
    id: number;
    title?: string;
    name?: string;
    poster_path: string | null;
    backdrop_path: string | null;
    genre_ids: number[];
    vote_average: number;
    release_date?: string;
    first_air_date?: string;
    media_type?: string;
  }>;
  total_pages: number;
  page: number;
}

function discoverItemToShow(item: DiscoverResult["results"][0], mediaType: "movie" | "tv"): Show {
  const genres: Genre[] = item.genre_ids
    .map((gid) => ({ id: String(gid), name: GENRE_MAP[gid] ?? "" }))
    .filter((g) => g.name);
  const id = String(item.id);
  typeHint.set(id, mediaType);
  return {
    id,
    name: item.title ?? item.name ?? "",
    kind: mediaType === "movie" ? "film" : "series",
    synopsis: "",
    posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : null,
    backdropUrl: item.backdrop_path ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}` : null,
    logoUrl: null,
    ageLimit: null,
    year: (item.release_date || item.first_air_date) ? new Date(item.release_date || item.first_air_date!).getFullYear() : null,
    episodeCount: null,
    genres,
    rating: item.vote_average ? Math.round(item.vote_average * 10) / 10 : null,
    badge: null,
    episodeCode: null,
    episodeAirDate: null,
  };
}

export async function fetchMovyBrowse(kind: TitleKind | null, genreId: string | null, page: number): Promise<Paged<Show>> {
  const cleanGenre = genreId?.replace(/"/g, "") || null;
  const types: ("movie" | "tv")[] = kind === "film" ? ["movie"] : kind === "series" ? ["tv"] : ["movie", "tv"];
  const all: Show[] = [];
  let hasMore = false;

  for (const type of types) {
    try {
      const params = new URLSearchParams({
        page: String(page),
        language: "en",
        include_adult: "false",
        include_video: "false",
        sort_by: "popularity.desc",
        with_original_language: "en",
      });
      if (cleanGenre) params.set("with_genres", cleanGenre);
      const res = await fetch(`/db-api/3/discover/${type}?${params}`);
      if (!res.ok) continue;
      const data: DiscoverResult = await res.json();
      all.push(...data.results.map((r) => discoverItemToShow(r, type)));
      if (data.page < data.total_pages) hasMore = true;
    } catch { /* one type may fail */ }
  }

  const seen = new Set<string>();
  const items = all.filter((s) => seen.has(s.id) ? false : (seen.add(s.id), true));
  return { items, page, hasMore };
}

export async function fetchMovyDetail(id: string): Promise<TitleDetail> {
  const hint = typeHint.get(id);
  const order: ("movie" | "tv")[] = hint === "tv" ? ["tv", "movie"] : ["movie", "tv"];
  for (const type of order) {
    const res = await fetch(`/movy-api/${type}/${id}`);
    if (!res.ok) continue;
    const html = await res.text();
    if (html.includes("Whoops, no signal")) continue;
    const data = parseNextData<{ props: { pageProps: { details: MovyDetail } } }>(html);
    if (data.props.pageProps.details) {
      const raw = data.props.pageProps.details;
      const td = detailToTitleDetail(raw);
      detailCache.set(id, { title: td, raw });
      return td;
    }
  }
  throw new Error(`Title ${id} not found on movy.sx`);
}

interface CachedDetail {
  title: TitleDetail;
  raw: MovyDetail;
}

const detailCache = new Map<string, CachedDetail>();

function titleIdFromEpisode(episodeId: string): string {
  const m = episodeId.match(/^(\d+)-s\d+e\d+$/);
  return m ? m[1]! : episodeId;
}

function isTvEpisodeId(episodeId: string): boolean {
  return /-s\d+e\d+$/.test(episodeId);
}

export async function fetchMovyEpisode(id: string): Promise<Episode> {
  const titleId = titleIdFromEpisode(id);
  if (isTvEpisodeId(id)) typeHint.set(titleId, "tv");
  const cached = detailCache.get(titleId);
  const detail = cached?.title ?? await fetchMovyDetail(titleId);
  const ep = detail.episodes.find((e) => e.id === id);
  if (!ep) throw new ApiError({ kind: "notPlayable" });
  return ep;
}

interface StreamSource { url: string; quality: string }
interface SourcesResponse { sources: StreamSource[]; subtitles?: { lang: string; label: string; url: string }[]; playlist?: string }

function imul(a: number, b: number): number { return Math.imul(a, b) >>> 0; }
function mix(e: number): number {
  e >>>= 0; e ^= e >>> 16; e = imul(e, 0x85ebca6b); e ^= e >>> 13; e = imul(e, 0xc2b2ae35); return (e ^ (e >>> 16)) >>> 0;
}
function rotl(e: number, a: number): number { e >>>= 0; a &= 31; return a === 0 ? e : ((e << a) | (e >>> (32 - a))) >>> 0; }

function decryptSources(b64: string, seed: string, mediaId: number): SourcesResponse {
  const raw = Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64.length / 4) * 4, "=")), c => c.charCodeAt(0));
  const S = new Map<number, number>();
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) h = imul((h ^ seed.charCodeAt(i)) >>> 0, 0x1000193);
  h = mix(h);
  let n = mix((h ^ mix(((mediaId >>> 0) ^ 0x9e3779b9) >>> 0)) >>> 0);
  for (let e = 0; e < 8; e++) {
    const a = n % 61;
    n = rotl((n + 0x9e3779b9) >>> 0, 7 + (7 & e));
    S.set(a, (n ^ mix(n)) >>> 0);
    n = mix((n + a) >>> 0);
  }
  let acc = mix((0xa5a5a5a5 ^ n) >>> 0);
  const out = new Uint8Array(raw.length);
  let ctr = 0, idx = 0;
  while (idx < raw.length) {
    const d = acc % 61;
    const has = S.has(d);
    const i = has ? 0xFFFFFFFF : 0;
    const r = (S.get(d) ?? 0) >>> 0;
    const c = imul(0x9e3779b9, ctr + 1);
    const s = (r ^ c) >>> 0;
    const t = acc;
    const b = ((t ^ s) | ((t & s & i) >>> 0)) >>> 0;
    const comb = (rotl((b + acc) >>> 0, d & 31) ^ rotl(acc, imul(d, 7) & 31)) >>> 0;
    acc = mix((comb + 0x9e3779b9) >>> 0);
    S.set(d, acc >>> 0);
    const v = acc >>> 0;
    ctr++;
    out[idx] = v & 0xFF; idx++;
    if (idx < raw.length) { out[idx] = (v >>> 8) & 0xFF; idx++; }
    if (idx < raw.length) { out[idx] = (v >>> 16) & 0xFF; idx++; }
    if (idx < raw.length) { out[idx] = (v >>> 24) & 0xFF; idx++; }
  }
  const dec = new Uint8Array(raw.length);
  for (let j = 0; j < raw.length; j++) dec[j] = raw[j]! ^ out[j]!;
  if (dec[0] !== 109 || dec[1] !== 118 || dec[2] !== 109 || dec[3] !== 49) throw new Error("bad seed");
  return JSON.parse(new TextDecoder().decode(dec.subarray(4))) as SourcesResponse;
}

export async function fetchMovyPlay(episodeId: string): Promise<PlayAccess> {
  const titleId = titleIdFromEpisode(episodeId);
  if (isTvEpisodeId(episodeId)) typeHint.set(titleId, "tv");
  let cached = detailCache.get(titleId);
  if (!cached) {
    await fetchMovyDetail(titleId);
    cached = detailCache.get(titleId);
  }
  if (!cached) throw new ApiError({ kind: "notPlayable" });
  const { raw } = cached;

  let seasonNum = "1";
  let epNum = "1";
  const seMatch = episodeId.match(/^(\d+)-s(\d+)e(\d+)$/);
  if (seMatch) {
    seasonNum = seMatch[2]!;
    epNum = seMatch[3]!;
  }

  const seedResp = await fetch(`/stream-api/seed?mediaId=${raw.tmdbId}`);
  if (!seedResp.ok) throw new ApiError({ kind: "notPlayable" });
  const { seed } = await seedResp.json() as { seed: string };

  const params = new URLSearchParams({
    title: raw.title,
    mediaType: raw.mediaType,
    year: String(raw.year ?? ""),
    episodeId: epNum,
    seasonId: seasonNum,
    tmdbId: String(raw.tmdbId),
    imdbId: raw.imdbId ?? "",
    enc: "2",
    seed,
  });
  const srcResp = await fetch(`/stream-api/miami/sources?${params}`);
  if (!srcResp.ok) throw new ApiError({ kind: "notPlayable" });

  let sources: SourcesResponse;
  try {
    sources = decryptSources(await srcResp.text(), seed, raw.tmdbId);
  } catch {
    throw new ApiError({ kind: "notPlayable" });
  }

  const CDN_HOST = "boldfield.top";
  const proxyCdn = (u: string) =>
    u.replace(/https?:\/\/[^/]+/, `/cdn-proxy/${CDN_HOST}`);

  const mid = sources.sources?.find((s) => s.quality === "720p")
    ?? sources.sources?.find((s) => s.quality === "480p")
    ?? sources.sources?.[0];
  const streamUrl = mid?.url ?? sources.playlist;
  if (!streamUrl) throw new ApiError({ kind: "notPlayable" });

  const parsed = new URL(streamUrl);
  const pathParts = parsed.pathname.match(/^(\/vd\/[^/]+)\//);
  const qualityMatch = parsed.pathname.match(/(s\d+p-v\d+-a\d+)/);
  let finalUrl: string;
  if (pathParts && qualityMatch) {
    finalUrl = `/hls-gen/${CDN_HOST}${pathParts[1]}/${qualityMatch[1]}.m3u8`;
  } else {
    finalUrl = proxyCdn(streamUrl);
  }

  return {
    streamUrl: finalUrl,
    subtitles: (sources.subtitles ?? []).map((s) => ({
      lang: s.lang,
      label: s.label,
      url: proxyCdn(s.url),
      isDefault: s.lang === "eng",
    })),
  };
}

export async function fetchMovySearch(query: string): Promise<Show[]> {
  const cleaned = query.trim();
  if (!cleaned) return [];
  try {
    const res = await fetch(`/movy-api/search?q=${encodeURIComponent(cleaned)}`);
    if (!res.ok) return [];
    const html = await res.text();
    if (html.includes("Whoops, no signal")) return [];
    const data = parseNextData<{ props: { pageProps: { results?: MovyMovie[] } } }>(html);
    return data.props.pageProps.results?.map((m) => toShow(m, null)) ?? [];
  } catch {
    return [];
  }
}
