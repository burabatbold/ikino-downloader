import { ApiError } from "@/shared/lib/errors";
import { invoke, unwrap } from "@/shared/api/http";
import { supabase } from "@/shared/api/supabase";
import type { HomeSection, Show } from "../domain/catalog";
import type { CatalogRepository } from "../domain/ports";
import { parseEpisode, parseGenre, parseShow } from "../domain/rows";

type Row = Record<string, unknown>;

const titleColumns =
  "id,name,description,poster_url,backdrop_url,logo_url,age_limit,year,kind,title_genres(genres(id,name)),episodes(count)";
const episodeColumns =
  "id,title_id,number,season,name,description,thumb_url,duration_sec,intro_start_sec,intro_end_sec,credits_start_sec,is_free";

const rows = (data: unknown) => (data ?? []) as Row[];

async function page(build: (from: number, to: number) => PromiseLike<{ data: unknown; error: never | null; status: number; count: number | null }>, pageNo: number, size: number) {
  const from = (pageNo - 1) * size;
  const res = await build(from, from + size - 1);
  const items = rows(unwrap(res as never));
  const hasMore = res.count === null ? items.length === size : from + items.length < res.count;
  return { items, hasMore };
}

/** catalog_repository.dart over supabase-js. */
export const supabaseCatalog = {
  async homeSections() {
    const data = unwrap(
      await supabase
        .from("home_sections")
        .select(`id,name,home_section_titles(position,titles(${titleColumns}))`)
        .order("position")
        .order("position", { referencedTable: "home_section_titles" }),
    );
    const sections: HomeSection[] = [];
    for (const row of rows(data)) {
      const titles = rows(row.home_section_titles).flatMap((e) => (e.titles ? [parseShow(e.titles as Row)] : []));
      if (titles.length) sections.push({ id: String(row.id), name: String(row.name), titles });
    }
    if (sections.length) return sections;
    const newest = rows(unwrap(await supabase.from("titles").select(titleColumns).order("created_at", { ascending: false }).limit(20)));
    return newest.length ? [{ id: "newest", name: "Шинээр нэмэгдсэн", titles: newest.map(parseShow) }] : [];
  },

  async latestEpisodes(pageNo, freeOnly) {
    const { items, hasMore } = await page((from, to) => {
      let q = supabase
        .from("episodes")
        .select(`${episodeColumns},titles!inner(${titleColumns})`, { count: "exact" })
        .order("published_at", { ascending: false });
      if (freeOnly) q = q.eq("is_free", true);
      return q.range(from, to) as never;
    }, pageNo, 20);
    return {
      page: pageNo,
      hasMore,
      items: items.flatMap((r) => (r.titles ? [{ episode: parseEpisode(r), title: parseShow(r.titles as Row) }] : [])),
    };
  },

  async browse(kind, genreId, pageNo) {
    const { items, hasMore } = await page((from, to) => {
      let q = supabase
        .from("titles")
        .select(genreId ? `${titleColumns},genre_filter:title_genres!inner(genre_id)` : titleColumns, { count: "exact" });
      if (kind) q = q.eq("kind", kind);
      if (genreId) q = q.eq("genre_filter.genre_id", genreId);
      return q.order("created_at", { ascending: false }).range(from, to) as never;
    }, pageNo, 24);
    return { page: pageNo, hasMore, items: items.map(parseShow) };
  },

  async titleDetail(id) {
    const found = rows(unwrap(await supabase.from("titles").select(titleColumns).eq("id", id).limit(1)));
    const first = found[0];
    if (!first) throw new ApiError({ kind: "notPlayable" });
    const title = parseShow(first);
    const [related, episodes] = await Promise.all([
      supabase
        .from("titles")
        .select(titleColumns)
        .eq("kind", title.kind)
        .neq("id", id)
        .order("created_at", { ascending: false })
        .limit(12)
        .then((r) => (r.error ? [] : rows(r.data).map(parseShow)), () => [] as Show[]),
      supabase
        .from("episodes")
        .select(episodeColumns)
        .eq("title_id", id)
        .order("number")
        .limit(title.kind === "series" ? 1000 : 1)
        .then((r) => rows(unwrap(r)).map(parseEpisode)),
    ]);
    // Derive seasons from episodes for Supabase-backed titles
    const seasonNumbers = [...new Set(episodes.map((e) => e.season))].sort((a, b) => a - b);
    const seasons = seasonNumbers.map((num) => ({
      number: num,
      name: `Season ${num}`,
      episodeCount: episodes.filter((e) => e.season === num).length,
    }));
    return { title, related, episodes, seasons, cast: [], trailerId: null };
  },

  async episode(id) {
    const found = rows(unwrap(await supabase.from("episodes").select(episodeColumns).eq("id", id).limit(1)));
    if (!found[0]) throw new ApiError({ kind: "notPlayable" });
    return parseEpisode(found[0]);
  },

  async play(episodeId) {
    const body = await invoke<Row>("play", { episode_id: episodeId });
    const url = typeof body.stream_url === "string" ? body.stream_url : null;
    if (!url) throw new ApiError({ kind: "notPlayable" });
    return {
      streamUrl: url,
      subtitles: rows(body.subtitles).map((s) => ({
        lang: String(s.lang ?? ""),
        label: String(s.label ?? ""),
        url: String(s.url ?? ""),
        isDefault: s.is_default === true,
      })),
    };
  },

  async search(query) {
    const cleaned = query.replace(/[*,()%\\]/g, "").trim();
    if (!cleaned) return [];
    return rows(unwrap(await supabase.from("titles").select(titleColumns).ilike("name", `*${cleaned}*`).order("name").limit(40))).map(parseShow);
  },

  async genres() {
    return rows(unwrap(await supabase.from("genres").select("id,name").order("position"))).map(parseGenre);
  },
} satisfies CatalogRepository;
