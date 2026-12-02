import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icon";
import { Skeleton } from "@/shared/ui/skeleton";
import { wideArt, type Show } from "../domain/catalog";
import { Img } from "@/shared/ui/Img";
import { PosterCard, PosterCardSkeleton } from "./PosterCard";

type More = { to: "/browse"; search: { section?: string; kind?: "series" | "film"; heading?: string } };

export function SectionHeader({ title, more }: { title: string; more?: More }) {
  const inner = (
    <h2 data-pp="rail-title" className="min-w-0 truncate text-[4.267vw] font-semibold leading-[1.362] text-[#f2f2f2] md:text-[22px] md:leading-[27.5px] md:tracking-[-0.015em] min-[105rem]:text-[26px]">
      {title}
      {more ? <Icon name="caretRight" size={18} className="ml-1.5 inline-block align-middle text-white/50" /> : null}
    </h2>
  );
  return (
    <div className="mb-4 px-(--rail-x)">
      {more ? (
        <Link {...more} data-pp="rail-more" className="inline-flex items-center transition-colors duration-150 hover:text-white">
          {inner}
        </Link>
      ) : inner}
    </div>
  );
}

/**
 * A horizontal rail. Native scrolling keeps touch, trackpad and keyboard working; on hover-capable screens round
 * ‹ › buttons page it by one screen and a mouse drag scrolls it.
 */
export function Rail({ title, more, children, label }: { title?: string; more?: More; children: ReactNode; label?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, children]);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    const [a, b] = el ? [el.children[0], el.children[1]] : [];
    if (!el || !(a instanceof HTMLElement)) return;
    // Pages by whole posters, as many as fit, like the reference's slider.
    const step = b instanceof HTMLElement ? b.offsetLeft - a.offsetLeft : a.offsetWidth;
    const perPage = Math.max(1, Math.floor((el.clientWidth - a.offsetLeft) / step));
    const max = el.scrollWidth - el.clientWidth;
    glide(el, Math.max(0, Math.min(max, el.scrollLeft + dir * perPage * step)));
  };

  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  return (
    <section aria-label={label ?? title} data-pp="rail" className="group/rail relative">
      {title ? <SectionHeader title={title} more={more} /> : null}
      <div className="relative">
        <div
          ref={scroller}
          onScroll={measure}
          onPointerDown={(e) => {
            if (e.pointerType !== "mouse" || e.button !== 0) return;
            drag.current = { x: e.clientX, left: scroller.current?.scrollLeft ?? 0, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            const el = scroller.current;
            if (!d || !el) return;
            const dx = e.clientX - d.x;
            if (!d.moved && Math.abs(dx) > 6) {
              d.moved = true;
              el.setPointerCapture(e.pointerId);
              el.style.scrollSnapType = "none";
            }
            if (d.moved) el.scrollLeft = d.left - dx;
          }}
          onPointerUp={(e) => {
            const d = drag.current;
            drag.current = null;
            const el = scroller.current;
            if (el) el.style.scrollSnapType = "";
            if (d?.moved) {
              el?.releasePointerCapture(e.pointerId);
              const swallow = (ev: Event) => {
                ev.preventDefault();
                ev.stopPropagation();
              };
              window.addEventListener("click", swallow, { capture: true, once: true });
              window.setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
            }
          }}
          className="flex snap-x snap-mandatory scroll-px-(--rail-x) gap-(--rail-gap) overflow-x-auto overscroll-x-contain px-(--rail-x) scrollbar-none"
        >
          {children}
        </div>
        <RailArrow side="left" hidden={edges.start} onClick={() => page(-1)} />
        <RailArrow side="right" hidden={edges.end} onClick={() => page(1)} />
      </div>
    </section>
  );
}

const GLIDE_MS = 500;
// CSS `ease`, the reference's slider curve: cubic-bezier(0.25, 0.1, 0.25, 1), solved for y at time t.
const ease = (t: number) => {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const u = (lo + hi) / 2;
    const x = 3 * (1 - u) ** 2 * u * 0.25 + 3 * (1 - u) * u * u * 0.25 + u ** 3;
    if (x < t) lo = u;
    else hi = u;
  }
  const u = (lo + hi) / 2;
  return 3 * (1 - u) ** 2 * u * 0.1 + 3 * (1 - u) * u * u + u ** 3;
};

/** Scrolls to `to` over 500ms on the `ease` curve; native smooth scrolling has its own, different timing. */
function glide(el: HTMLElement, to: number) {
  const from = el.scrollLeft;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.scrollLeft = to;
    return;
  }
  el.style.scrollSnapType = "none";
  const t0 = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - t0) / GLIDE_MS);
    el.scrollLeft = from + (to - from) * ease(t);
    if (t < 1) requestAnimationFrame(tick);
    else el.style.scrollSnapType = "";
  };
  requestAnimationFrame(tick);
}

function RailArrow({ side, hidden, onClick }: { side: "left" | "right"; hidden: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      data-pp={side === "right" ? "rail-arrow-next" : "rail-arrow-prev"}
      onClick={onClick}
      className={cn(
        "group/arrow absolute top-0 bottom-0 z-10 hidden w-12 cursor-pointer items-center justify-center border-0 bg-transparent p-0 text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)] transition-opacity duration-200 [@media(hover:hover)_and_(pointer:fine)]:flex",
        side === "left" ? "left-0" : "right-0",
        hidden ? "pointer-events-none opacity-0" : "opacity-0 group-hover/rail:opacity-100",
      )}
    >
      <Icon name={side === "left" ? "caretLeft" : "caretRight"} size={32} className="transition-transform duration-200 ease-[var(--ease-out)] group-hover/arrow:scale-[1.2]" />
    </button>
  );
}

export function PosterRail({ title, shows, more }: { title: string; shows: readonly Show[]; more?: More }) {
  return (
    <Rail title={title} more={more}>
      {shows.map((s) => (
        <PosterCard key={s.id} show={s} className="w-(--poster-w) snap-start" />
      ))}
    </Rail>
  );
}

export function RailSkeleton() {
  return (
    <div aria-hidden>
      <div className="mb-4 px-(--rail-x)">
        <Skeleton className="h-5 w-40 rounded md:h-8" />
      </div>
      <div className="flex gap-(--rail-gap) overflow-hidden px-(--rail-x)">
        {Array.from({ length: 7 }, (_, i) => (
          <PosterCardSkeleton key={i} className="w-(--poster-w)" />
        ))}
      </div>
    </div>
  );
}

/** The Top 10 rail: a wide featured card first, then poster cards with rank badges. */
export function Top10Rail({ shows }: { shows: readonly Show[] }) {
  const top10 = shows.slice(0, 10);
  if (!top10.length) return null;
  const featured = top10[0]!;
  const rest = top10.slice(1);

  return (
    <Rail title={"Top 10 on BI Box"}>
      <Top10FeaturedCard show={featured} />
      {rest.map((s, i) => (
        <PosterCard key={s.id} show={s} badge={`${i + 2}`} badgeVariant="top10" className="w-(--poster-w) snap-start" />
      ))}
    </Rail>
  );
}

function Top10FeaturedCard({ show }: { show: Show }) {
  return (
    <Link
      to="/title/$id"
      params={{ id: show.id }}
      draggable={false}
      className="group block w-[616px] shrink-0 snap-start"
    >
      <div className="relative h-[300px] overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        <Img src={wideArt(show)} eager className="absolute inset-0" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#181818]/90 via-[#181818]/60 to-transparent" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#181818]/80 via-transparent to-transparent" />
        <div className="relative flex h-full flex-col justify-end gap-2 p-6 pb-5">
          {show.logoUrl ? (
            <img src={show.logoUrl} alt={show.name} draggable={false} className="max-h-[56px] max-w-[250px] object-contain object-left" />
          ) : (
            <h3 className="line-clamp-2 text-[22px] font-bold leading-tight text-white">{show.name}</h3>
          )}
          {show.synopsis ? (
            <p className="line-clamp-3 max-w-[480px] text-[13px] leading-[1.4] text-white/60">{show.synopsis}</p>
          ) : null}
          <span className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-[8px] bg-white/10 px-4 py-2 text-[13px] font-semibold text-white backdrop-blur-sm">
            See trailer
          </span>
        </div>
        <Top10Badge rank={1} />
      </div>
      <h3 className="mt-2 line-clamp-1 text-[14px] font-normal leading-[1.362] text-white/80 group-hover:text-[#E50914] transition-colors duration-250">{show.name}</h3>
      <p className="mt-1 truncate text-[12px] text-white/50">
        {[show.rating ? `★ ${show.rating}` : null, show.year, show.kind === "series" ? "Show" : "Movie"].filter(Boolean).join(" · ")}
      </p>
    </Link>
  );
}

function Top10Badge({ rank }: { rank: number }) {
  return (
    <span className="absolute left-0 top-0 flex h-[36px] w-[30px] flex-col items-center justify-center rounded-br-[4px] bg-[#E50914] text-white">
      <span className="text-[8px] font-extrabold uppercase leading-none">TOP</span>
      <span className="text-[14px] font-extrabold leading-none">{rank}</span>
    </span>
  );
}

const BADGE_LABEL: Record<string, string> = { new_season: "New season", new_episode: "New episode" };

function formatAirDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function landscapeMeta(show: Show): string {
  const parts: string[] = [];
  if (show.rating) parts.push(`★ ${show.rating}`);
  if (show.episodeCode) {
    parts.push(show.episodeCode);
    if (show.episodeAirDate) parts.push(formatAirDate(show.episodeAirDate));
  } else {
    if (show.year) parts.push(String(show.year));
    parts.push(show.kind === "series" ? "Show" : "Movie");
  }
  return parts.join(" · ");
}

function LandscapeCard({ show, badge }: { show: Show; badge?: string }) {
  const badgeText = show.badge ? BADGE_LABEL[show.badge] : null;
  return (
    <Link to="/title/$id" params={{ id: show.id }} draggable={false} className="group block w-[320px] shrink-0 snap-start">
      <div className="relative aspect-video overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        <Img src={wideArt(show)} className="absolute inset-0" />
        {badge ? (
          <span className="absolute right-2 top-2 rounded-[4px] bg-white px-1.5 py-0.5 text-[11px] font-bold leading-[14px] text-black">{badge}</span>
        ) : null}
        {badgeText ? (
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-[4px] bg-[#E50914] px-2 py-1 text-[11px] font-bold leading-[14px] text-white whitespace-nowrap">
            {badgeText}
          </span>
        ) : null}
      </div>
      <h3 className="mt-2 line-clamp-1 text-[14px] font-normal leading-[1.362] text-white/80">{show.name}</h3>
      <p className="mt-1 truncate text-[12px] text-white/50">{landscapeMeta(show)}</p>
    </Link>
  );
}

const POPULAR_GENRES = [
  { id: "35", name: "Comedy", img: "/img/w780/eQQ5z8oHYBGTAVsvRm9TYibCWVD.jpg/q65.webp" },
  { id: "28", name: "Action", img: "/img/w780/rObL4of4eFA8yWaN9pRFo9aOVNi.jpg/q65.webp" },
  { id: "18", name: "Drama", img: "/img/w780/nfcXn5yvBejpbljQIBrTlOMQZoC.jpg/q65.webp" },
  { id: "27", name: "Horror", img: "/img/w780/f1TVhqJJdxMvUsUDuKHS0ekgYkk.jpg/q65.webp" },
  { id: "10749", name: "Romance", img: "/img/w780/jxE6XT9LTgm3GWN8QuEpizHqDlh.jpg/q65.webp" },
];

function GenreCard({ genre }: { genre: (typeof POPULAR_GENRES)[number] }) {
  return (
    <Link
      to="/browse"
      search={{ genre: genre.id, heading: genre.name }}
      draggable={false}
      className="group block w-[280px] shrink-0 snap-start"
    >
      <div className="relative h-[140px] overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
        <img
          src={`https://www.movy.sx${genre.img}`}
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover opacity-60 transition-opacity duration-250 group-hover:opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <span className="absolute bottom-3 left-4 text-[16px] font-bold text-white">{genre.name}</span>
      </div>
    </Link>
  );
}

export function PopularGenresRail() {
  return (
    <Rail title="Popular Genres" more={{ to: "/browse", search: { heading: "Genres" } }}>
      {POPULAR_GENRES.map((g) => (
        <GenreCard key={g.id} genre={g} />
      ))}
    </Rail>
  );
}

export function LandscapeRail({ title, shows, more }: { title: string; shows: readonly Show[]; more?: More }) {
  return (
    <Rail title={title} more={more}>
      {shows.map((s) => (
        <LandscapeCard key={s.id} show={s} />
      ))}
    </Rail>
  );
}
