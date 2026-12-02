import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { useBrowseFeed, useHomeSections } from "../application/queries";
import type { Show, TitleKind } from "../domain/catalog";
import { wideArt } from "../domain/catalog";
import { LoadMore } from "./feed";
import { PosterRail } from "./Rail";

const kindHeading = (kind: TitleKind | undefined) => (kind === "series" ? "Shows" : kind === "film" ? "Movies" : "Movies & Shows");
const kindSubtitle = (kind: TitleKind | undefined) =>
  kind === "series" ? "Discover the latest and greatest shows" : kind === "film" ? "Discover the latest and greatest films" : "Discover movies and shows";
const allLabel = (kind: TitleKind | undefined) => (kind === "series" ? "All shows" : kind === "film" ? "All movies" : "All movies & shows");

const GENRE_OPTIONS: { id: string; name: string }[] = [
  { id: "28", name: "Action" },
  { id: "35", name: "Comedy" },
  { id: "27", name: "Horror" },
  { id: "18", name: "Drama" },
  { id: "10749", name: "Romance" },
  { id: "878", name: "Science Fiction" },
  { id: "12", name: "Adventure" },
  { id: "53", name: "Thriller" },
  { id: "16", name: "Animation" },
  { id: "80", name: "Crime" },
  { id: "14", name: "Fantasy" },
  { id: "9648", name: "Mystery" },
  { id: "99", name: "Documentary" },
  { id: "10751", name: "Family" },
  { id: "36", name: "History" },
  { id: "10402", name: "Music" },
  { id: "10752", name: "War" },
  { id: "37", name: "Western" },
];

export function BrowsePage() {
  const search = useSearch({ from: "/shell/browse" });
  const genreFromSection = search.section?.startsWith("genre-") ? search.section.slice(6) : null;
  if (genreFromSection) return <Catalog key={`genre-${genreFromSection}`} genre={genreFromSection} heading={search.heading} />;
  return search.section ? <SectionGrid sectionId={search.section} heading={search.heading} /> : <Catalog key={`${search.kind}-${search.genre}`} {...search} />;
}

function FilterDropdown({ label, badge, open, onToggle, children }: { label: string; badge?: number; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onToggle();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open, onToggle]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={onToggle}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/[0.12] bg-transparent px-4 text-[14px] font-medium text-white/80 transition-colors duration-200 hover:border-white/[0.22] hover:text-white"
      >
        {label}
        {badge ? (
          <span className="grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold leading-none text-black">{badge}</span>
        ) : null}
        <Icon name="caretRight" size={12} className={`text-white/50 transition-transform duration-200 ${open ? "-rotate-90" : "rotate-90"}`} />
      </button>
      {open ? (
        <div className="absolute bottom-full left-0 z-30 mb-2 rounded-xl border border-white/[0.1] bg-[#1a1a1a] p-4 shadow-2xl">
          {children}
        </div>
      ) : null}
    </div>
  );
}

function GenresDropdown({ activeGenre, kind, onSelect }: { activeGenre: string | null; kind?: TitleKind; onSelect: (id: string, name: string) => void }) {
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((v) => !v), []);
  const badge = activeGenre ? 1 : undefined;

  return (
    <FilterDropdown label="Genres" badge={badge} open={open} onToggle={toggle}>
      <div className="grid w-[380px] grid-cols-[1fr_1fr] gap-x-4 gap-y-0.5">
        {GENRE_OPTIONS.map((g) => (
          <label
            key={g.id}
            className="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[14px] text-white/80 transition-colors hover:bg-white/[0.06]"
          >
            <span
              className={`grid size-[18px] shrink-0 place-items-center rounded-[4px] border transition-colors ${
                activeGenre === g.id ? "border-white bg-white" : "border-white/30 bg-transparent"
              }`}
            >
              {activeGenre === g.id ? <Icon name="check" size={12} className="text-black" /> : null}
            </span>
            <span className="whitespace-nowrap">{g.name}</span>
            <input
              type="checkbox"
              checked={activeGenre === g.id}
              onChange={() => { onSelect(g.id, g.name); setOpen(false); }}
              className="sr-only"
            />
          </label>
        ))}
      </div>
    </FilterDropdown>
  );
}

function ActiveFilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/[0.12] px-3 text-[13px] font-medium text-white/90 transition-colors duration-150 hover:bg-white/[0.18]"
    >
      {label}
      <Icon name="close" size={14} className="text-white/60" />
    </button>
  );
}

function BrowseGridCard({ show }: { show: Show }) {
  return (
    <Link to="/title/$id" params={{ id: show.id }} draggable={false} className="group block">
      <div className="relative aspect-video overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        <Img src={wideArt(show)} className="absolute inset-0" />
        {show.badge === "new_season" || show.badge === "new_episode" ? (
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-[4px] bg-[#E50914] px-2 py-1 text-[11px] font-bold leading-[14px] text-white whitespace-nowrap">
            {show.badge === "new_season" ? "Recently added" : "New episode"}
          </span>
        ) : null}
      </div>
      <h3 className="mt-2 line-clamp-1 text-[14px] font-normal leading-[1.362] text-white/80">{show.name}</h3>
      <p className="mt-1 truncate text-[12px] text-white/50">
        {[show.rating ? `★ ${show.rating}` : null, show.year, show.kind === "series" ? "Show" : "Movie"].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}

function BrowseGridSkeleton({ count = 20 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-video w-full rounded-[10px]" />
          <Skeleton className="mt-2 h-[19px] w-4/5 rounded" />
          <Skeleton className="mt-1 h-[16px] w-1/2 rounded" />
        </div>
      ))}
    </div>
  );
}

function Catalog({ kind, genre, heading }: { kind?: TitleKind; genre?: string; heading?: string }) {
  const navigate = useNavigate();
  const cleanGenre = genre?.replace(/"/g, "") || undefined;
  const feed = useBrowseFeed(kind ?? null, cleanGenre ?? null);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const home = useHomeSections();

  const trendingShows = home.data?.[0]?.titles.filter((s) => {
    if (!kind) return true;
    return kind === "film" ? s.kind === "film" : s.kind === "series";
  });

  const title = cleanGenre ? kindHeading(kind) : (heading ?? kindHeading(kind));
  const genreName = cleanGenre ? (heading ?? GENRE_OPTIONS.find((g) => g.id === cleanGenre)?.name ?? cleanGenre) : null;

  const clearGenre = () => void navigate({ to: "/browse", search: { kind, heading: kind ? kindHeading(kind) : undefined } });
  const selectGenre = (id: string, name: string) => {
    if (id === cleanGenre) { clearGenre(); return; }
    void navigate({ to: "/browse", search: { kind, genre: id, heading: name } });
  };

  return (
    <main className="pb-24">
      <div className="px-(--rail-x) pt-28 md:pt-32">
        <h1 className="text-[40px] font-bold leading-[1.1] text-white">{title}</h1>
        <p className="mt-2 text-[15px] text-white/50">{kindSubtitle(kind)}</p>
      </div>

      {trendingShows && trendingShows.length > 0 ? (
        <div className="mt-10">
          <PosterRail title="Trending in Mongolia" shows={trendingShows.slice(0, 10)} />
        </div>
      ) : null}

      <div className="mt-10 px-(--rail-x)">
        <h2 className="text-[22px] font-bold text-white">{allLabel(kind)}</h2>

        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-2.5">
            <GenresDropdown activeGenre={cleanGenre ?? null} kind={kind} onSelect={selectGenre} />
          </div>
          <button
            type="button"
            className="hidden items-center gap-1.5 text-[14px] text-white/50 transition-colors duration-200 hover:text-white md:inline-flex"
          >
            Sort by: <span className="font-semibold text-white">Most popular</span>
            <Icon name="caretRight" size={12} className="rotate-90 text-white/50" />
          </button>
        </div>

        {genreName ? (
          <div className="mt-3 flex items-center gap-2.5">
            <ActiveFilterChip label={genreName} onRemove={clearGenre} />
            <button type="button" onClick={clearGenre} className="text-[13px] text-white/50 transition-colors duration-150 hover:text-white">
              Reset
            </button>
          </div>
        ) : null}

        <div className="mt-6">
          {feed.isPending ? (
            <BrowseGridSkeleton />
          ) : feed.isError && !items.length ? (
            <ErrorView className="pt-16" error={feed.error} onRetry={() => void feed.refetch()} />
          ) : !items.length ? (
            <EmptyState className="pt-20" icon="clips" title="No results found" message="No movies or shows in this section." />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
                {items.map((s) => (
                  <BrowseGridCard key={s.id} show={s} />
                ))}
              </div>
              <LoadMore hasMore={!!feed.hasNextPage} loading={feed.isFetchingNextPage} failed={feed.isFetchNextPageError} onMore={() => void feed.fetchNextPage()} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

const SECTION_PAGE_SIZE = 20;

function SectionGrid({ sectionId, heading }: { sectionId: string; heading?: string }) {
  const home = useHomeSections();
  const section = home.data?.find((s) => s.id === sectionId);
  const allTitles = section?.titles ?? [];
  const [visible, setVisible] = useState(SECTION_PAGE_SIZE);
  const shown = allTitles.slice(0, visible);
  const hasMore = visible < allTitles.length;
  const loadMore = useCallback(() => setVisible((v) => Math.min(v + SECTION_PAGE_SIZE, allTitles.length)), [allTitles.length]);

  return (
    <main className="pb-24">
      <div className="px-(--rail-x) pt-28 md:pt-32">
        <h1 className="text-[40px] font-bold leading-[1.1] text-white">{section?.name ?? heading ?? ""}</h1>
      </div>
      <div className="mt-6 px-(--rail-x)">
        {home.isPending ? (
          <BrowseGridSkeleton />
        ) : home.isError ? (
          <ErrorView className="pt-16" error={home.error} onRetry={() => void home.refetch()} />
        ) : !allTitles.length ? (
          <EmptyState className="pt-20" icon="clips" title="No results found" message="No movies or shows in this section." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
              {shown.map((s) => (
                <BrowseGridCard key={s.id} show={s} />
              ))}
            </div>
            <LoadMore hasMore={hasMore} loading={false} failed={false} onMore={loadMore} />
          </>
        )}
      </div>
    </main>
  );
}
