import { Link } from "@tanstack/react-router";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import type { Show } from "../domain/catalog";
import { usePosterHover } from "./HoverPreview";

/**
 * A 3:4 poster that opens the title, its name (two lines) and a "Genre | Series" line under it. Series carry an
 * episode-count badge. On hover-capable screens a rest on the poster opens the hover card.
 */
export function PosterCard({ show, className, badge, badgeVariant, eager }: { show: Show; className?: string; badge?: string; badgeVariant?: "top10"; eager?: boolean }) {
  const hover = usePosterHover(show);
  return (
    <Link
      to="/title/$id"
      params={{ id: show.id }}
      draggable={false}
      className={cn("group block shrink-0 rounded-[10px] outline-offset-4 transition-transform duration-300 active:scale-[0.98]", className)}
    >
      <div {...hover} data-pp="poster" className="relative aspect-[2/3] overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        {show.posterUrl ? (
          <Img src={show.posterUrl} eager={eager} className="absolute inset-0" />
        ) : (
          <div className="absolute inset-0 flex items-end bg-surface p-2 text-caption font-semibold text-fg-2">{show.name}</div>
        )}
        {badge ? (
          badgeVariant === "top10" ? (
            <span className="absolute left-0 top-0 flex h-[36px] w-[30px] flex-col items-center justify-center rounded-br-[4px] bg-[#E50914] text-white">
              <span className="text-[8px] font-extrabold uppercase leading-none">TOP</span>
              <span className="text-[14px] font-extrabold leading-none">{badge}</span>
            </span>
          ) : (
            <span className="absolute left-0 top-0 flex h-9 w-[30px] items-center justify-center rounded-br-[6px] bg-white px-0.5 pb-1 pt-[5px] text-[16px] font-bold leading-none text-black">{badge}</span>
          )
        ) : null}
        {show.episodeCount ? (
          <span data-pp="card-badge" className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] flex h-[30px] items-center justify-end whitespace-nowrap bg-gradient-to-b from-transparent to-black/50 pr-2 text-[12px] font-normal leading-[1.362] text-white/84">
            <Icon name="play" size={16} weight="fill" />
            {show.episodeCount}
          </span>
        ) : null}
      </div>
      <h3 data-pp="card-title" className="mt-2 line-clamp-1 text-[14px] font-normal leading-[1.362] text-white/80">{show.name}</h3>
      <p data-pp="card-meta" className="mt-1 hidden truncate text-[12px] font-normal leading-[18px] text-white/50 md:block">{[show.rating ? `★ ${show.rating}` : null, show.year, show.kind === "series" ? "Show" : "Movie"].filter(Boolean).join(" · ")}</p>
    </Link>
  );
}

export function PosterCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("shrink-0", className)}>
      <Skeleton className="aspect-[2/3] w-full rounded-[10px]" />
      <Skeleton className="mt-2 h-[19px] w-4/5 rounded" />
      <Skeleton className="mt-2 hidden h-[18px] w-1/2 rounded md:block" />
    </div>
  );
}

/** Three columns on phones, more as the page widens. */
export const posterGridClass =
  "grid grid-cols-3 gap-x-2.5 gap-y-5 sm:grid-cols-4 md:gap-x-4 md:gap-y-7 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-7";

export function PosterGrid({ shows }: { shows: readonly Show[] }) {
  return (
    <div className={posterGridClass}>
      {shows.map((s, i) => (
        <div key={s.id} className="animate-rise" style={{ animationDelay: `${Math.min(i % 12, 8) * 35}ms` }}>
          <PosterCard show={s} />
        </div>
      ))}
    </div>
  );
}

export function PosterGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className={posterGridClass}>
      {Array.from({ length: count }, (_, i) => (
        <PosterCardSkeleton key={i} />
      ))}
    </div>
  );
}
