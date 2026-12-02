import { Link } from "@tanstack/react-router";
import { Skeleton } from "@/shared/ui/skeleton";
import { useGenres, useHomeSections } from "../application/queries";
import { PosterCard, PosterCardSkeleton } from "./PosterCard";

const heading = "mb-4 text-[20px] font-bold leading-[1.362] text-white/84";

/** "Төрөл": every genre as a 32px pill (white/10, 12px white/70), wrapping with 8px gaps. */
export function GenreTags() {
  const genres = useGenres();
  if (genres.data?.length === 0) return null;
  return (
    <section className="px-(--rail-x)">
      <h2 data-pp="nf-tags-title" className={heading}>
        Genres
      </h2>
      <div className="flex flex-wrap gap-2">
        {genres.data
          ? genres.data.map((g) => (
              <Link
                key={g.id}
                to="/browse"
                search={{ genre: g.id, heading: g.name }}
                data-pp="nf-tag"
                className="h-8 rounded-full bg-white/10 px-3 text-[12px] leading-8 text-white/70 transition-colors duration-150 hover:bg-white/15"
              >
                {g.name}
              </Link>
            ))
          : [72, 110, 90, 64, 120, 84].map((w) => <Skeleton key={w} className="h-8 rounded-full" style={{ width: w }} />)}
      </div>
    </section>
  );
}

/** "Танд таалагдаж магадгүй" as a grid: 3 columns on phones, 4 from 48rem, 6 from 64rem, 24px gaps on desktop. */
export function MaybeYouLikeGrid() {
  const sections = useHomeSections().data;
  const shows = sections?.flatMap((s) => s.titles).slice(0, 12);
  if (sections && !shows?.length) return null;
  return (
    <section className="px-(--rail-x)">
      <h2 data-pp="nf-rail-title" className={heading}>
        You may also like
      </h2>
      <div className="grid grid-cols-3 gap-x-[2vw] gap-y-5 md:grid-cols-4 md:gap-6 lg:grid-cols-6">
        {shows ? shows.map((s) => <PosterCard key={s.id} show={s} />) : Array.from({ length: 6 }, (_, i) => <PosterCardSkeleton key={i} />)}
      </div>
    </section>
  );
}
