import { Link, useNavigate, useSearch as useRouteSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { wideArt, type Show } from "../domain/catalog";
import { useGenres, useSearch } from "../application/queries";
import { MaybeYouLike } from "./HomePage";

export function SearchPage() {
  const { q = "" } = useRouteSearch({ from: "/shell/search" });
  const navigate = useNavigate({ from: "/search" });
  const [text, setText] = useState(q);
  const [query, setQuery] = useState(q.trim());
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const next = text.trim();
      setQuery(next);
      void navigate({ search: { q: next || undefined }, replace: true });
    }, 350);
    return () => window.clearTimeout(id);
  }, [text, navigate]);

  useEffect(() => input.current?.focus(), []);

  const results = useSearch(query);
  const genres = useGenres();
  const typing = text.trim().length > 0;

  return (
    <main className="mx-auto max-w-[1400px] px-4 pb-24 pt-6 md:px-(--gutter) md:pt-10">
      <label className="flex h-14 items-center gap-3 rounded-[10px] border border-white/[0.06] bg-[#181818] px-5 transition-colors duration-200 focus-within:border-white/[0.12]">
        <Icon name="search" size={20} className="shrink-0 text-white/50" />
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") setQuery(text.trim());
            if (e.key === "Escape") setText("");
          }}
          enterKeyHint="search"
          placeholder="Search movies and shows..."
          aria-label="Search movies and shows"
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/40"
        />
        {typing ? (
          <button
            type="button"
            aria-label="Clear"
            onClick={() => { setText(""); input.current?.focus(); }}
            className="grid size-7 shrink-0 place-items-center rounded-full text-white/50 transition-colors hover:text-white"
          >
            <Icon name="close" size={18} />
          </button>
        ) : null}
      </label>

      <div className="mt-8">
        {!typing ? (
          <div className="animate-fade space-y-8">
            <section>
              <h2 className="text-[18px] font-semibold text-white">Categories</h2>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link
                  to="/browse"
                  search={{ kind: "series", heading: "Shows" }}
                  className="inline-flex h-9 items-center rounded-full border border-white/[0.12] px-4 text-[13px] font-medium text-white/80 transition-colors duration-200 hover:border-white/[0.22] hover:text-white"
                >
                  Shows
                </Link>
                <Link
                  to="/browse"
                  search={{ kind: "film", heading: "Movies" }}
                  className="inline-flex h-9 items-center rounded-full border border-white/[0.12] px-4 text-[13px] font-medium text-white/80 transition-colors duration-200 hover:border-white/[0.22] hover:text-white"
                >
                  Movies
                </Link>
              </div>
            </section>
            {genres.data?.length ? (
              <section>
                <h2 className="text-[18px] font-semibold text-white">Genres</h2>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {genres.data.map((g) => (
                    <Link
                      key={g.id}
                      to="/browse"
                      search={{ genre: g.id, heading: g.name }}
                      className="inline-flex h-9 items-center rounded-full border border-white/[0.12] px-4 text-[13px] font-medium text-white/80 transition-colors duration-200 hover:border-white/[0.22] hover:text-white"
                    >
                      {g.name}
                    </Link>
                  ))}
                </div>
              </section>
            ) : genres.isPending ? (
              <section>
                <Skeleton className="mb-4 h-5 w-24 rounded" />
                <div className="flex flex-wrap gap-2.5">
                  {[72, 110, 90, 64, 120, 84].map((w) => (
                    <Skeleton key={w} className="h-9 rounded-full" style={{ width: w }} />
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : results.isError ? (
          <ErrorView className="pt-16" error={results.error} onRetry={() => void results.refetch()} />
        ) : !results.data || (results.isFetching && results.data.length === 0) ? (
          <ResultGridSkeleton />
        ) : results.data.length === 0 ? (
          <div className="pt-10">
            <EmptyState
              icon="searchEmpty"
              title="No results found"
              message={`No movies or shows match "${query}". Try a different search.`}
            />
            <div className="-mx-4 mt-6 md:-mx-(--gutter)">
              <MaybeYouLike />
            </div>
          </div>
        ) : (
          <section key={query} className="animate-fade">
            <h2 className="mb-5 text-[18px] font-semibold text-white">
              Movies & shows · {results.data.length}
            </h2>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
              {results.data.map((s) => (
                <SearchResultCard key={s.id} show={s} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function SearchResultCard({ show }: { show: Show }) {
  return (
    <Link
      to="/title/$id"
      params={{ id: show.id }}
      draggable={false}
      className="group block"
    >
      <div className="relative aspect-video overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        <Img src={wideArt(show)} className="absolute inset-0" />
      </div>
      <h3 className="mt-2 line-clamp-1 text-[14px] font-normal leading-[1.362] text-white/80">
        {show.name}
      </h3>
      <p className="mt-1 truncate text-[12px] text-white/50">
        {[show.rating ? `★ ${show.rating}` : null, show.year, show.kind === "series" ? "Show" : "Movie"].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}

function ResultGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-video rounded-[10px]" />
          <Skeleton className="mt-2 h-[19px] w-4/5 rounded" />
          <Skeleton className="mt-1.5 h-[16px] w-1/2 rounded" />
        </div>
      ))}
    </div>
  );
}
