import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { useReducedMotion } from "@/shared/lib/hooks";
import { Icon, PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { wideArt, type Show } from "../domain/catalog";

const AUTOPLAY_MS = 7000;

/**
 * Active slide with autoplay. Separates explicit pause (button) from transient interaction pauses (focus/touch)
 * so the button toggle survives blur events.
 */
function useSlides(count: number) {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const reduced = useReducedMotion();
  const autoplay = !userPaused && !interacting && !reduced && count > 1;

  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, autoplay, count]);

  const go = (i: number) => setIndex(((i % count) + count) % count);
  return {
    index: count ? index % count : 0,
    go,
    setInteracting,
    userPaused,
    togglePause: () => setUserPaused((p) => !p),
    autoplay,
  };
}

/** Meta items for the dot-separated line: age, year, kind, genres, episode count. */
function metaItems(show: Show): string[] {
  const items: string[] = [];
  if (show.rating) items.push(`★ ${show.rating}`);
  if (show.year) items.push(String(show.year));
  items.push(show.kind === "film" ? "Movie" : "Series");
  for (const g of show.genres.slice(0, 2)) items.push(g.name);
  if (show.episodeCount) items.push(`${show.episodeCount} episodes`);
  return items;
}

/**
 * Billboard hero — exact movy.sx clone.
 * Full-bleed backdrop with crossfade slides, left-aligned content on desktop,
 * centred on phone, bar-shaped dot indicators bottom-right (desktop) / bottom-centre (phone).
 * Height: 53.4vw desktop, 122.667% phone aspect ratio.
 * Background: #0f0f0f throughout. All gradients use rgba(15,15,15,...).
 */
export function Hero({ titles, label }: { titles: readonly Show[] | undefined; label: string }) {
  const { index, go, setInteracting, userPaused, togglePause, autoplay } = useSlides(titles?.length ?? 0);
  const touch = useRef<number | null>(null);
  if (!titles) return <HeroSkeleton />;
  if (!titles.length) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onFocus={() => setInteracting(true)}
      onBlur={() => setInteracting(false)}
      onTouchStart={(e) => {
        touch.current = e.touches[0]?.clientX ?? null;
        setInteracting(true);
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        const end = e.changedTouches[0]?.clientX;
        touch.current = null;
        setInteracting(false);
        if (start != null && end != null && Math.abs(end - start) > 40) go(index + (end < start ? 1 : -1));
      }}
      className="relative w-full overflow-hidden bg-[#0f0f0f]"
    >
      <style>{`@keyframes heroProgress{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>

      {/* Aspect-ratio spacer: phone 122.667%, desktop 53.4vw */}
      <div className="w-full pt-[122.667%] md:pt-[53.4vw]" />

      {titles.map((t, i) => (
        <Slide key={t.id} show={t} active={i === index} />
      ))}

      {/* Subpixel seal for phone bottom edge */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -bottom-px z-[2] h-[3px] bg-[#0f0f0f] md:hidden" />

      {titles.length > 1 && (
        <DotIndicators
          count={titles.length}
          index={index}
          go={go}
          autoplay={autoplay}
          userPaused={userPaused}
          togglePause={togglePause}
          label={label}
        />
      )}
    </section>
  );
}

function Slide({ show, active }: { show: Show; active: boolean }) {
  const navigate = useNavigate();
  const meta = metaItems(show);

  return (
    <div
      aria-hidden={!active}
      inert={!active}
      className="absolute inset-0 transition-opacity duration-[600ms] ease-[var(--ease-decelerate)]"
      style={{ opacity: active ? 1 : 0, zIndex: active ? 1 : 0 }}
    >
      {/* Full-bleed backdrop */}
      <Link to="/title/$id" params={{ id: show.id }} tabIndex={-1} className="absolute inset-0">
        <Img
          src={wideArt(show)}
          eager={active}
          className="absolute inset-0 bg-transparent"
          imgClassName="object-cover object-[50%_28%]"
        />
      </Link>

      {/* --- Gradient overlays: combined in one div, using rgba(15,15,15,...) --- */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: [
            "linear-gradient(rgba(15,15,15,0) 50%, rgba(15,15,15,0.12) 64%, rgba(15,15,15,0.28) 76%, rgba(15,15,15,0.46) 86%, rgba(15,15,15,0.64) 94%, rgba(15,15,15,0.78) 100%)",
            "linear-gradient(90deg, rgba(15,15,15,0.78) 0%, rgba(15,15,15,0.56) 16%, rgba(15,15,15,0.36) 32%, transparent 56%)",
          ].join(", "),
        }}
      />

      {/* --- Content: centred on phone, left-aligned on desktop --- */}
      <div
        className={cn(
          "absolute inset-x-0 bottom-[8vw] flex flex-col items-center gap-[4.267vw] px-[4.267vw]",
          "md:inset-x-auto md:bottom-[15%] md:left-24 md:items-start md:gap-4 md:px-0",
        )}
      >
        {/* Trending badge (desktop only) */}
        <div className="hidden items-center gap-1.5 text-sm font-medium text-white/80 md:flex">
          <Icon name="sparkle" size={18} />
          <span>Trending</span>
        </div>

        {/* Title: logo image when available, text fallback */}
        {show.logoUrl ? (
          <Link to="/title/$id" params={{ id: show.id }} className="rounded-md">
            <img
              src={show.logoUrl}
              alt={show.name}
              draggable={false}
              className="max-h-[80px] w-auto object-contain transition-opacity duration-[350ms] md:max-h-[150px]"
            />
          </Link>
        ) : (
          <h2
            className={cn(
              "line-clamp-2 w-full break-words text-center font-bold text-white transition-opacity duration-[350ms]",
              "text-[6.4vw] leading-[1.362]",
              "md:max-w-[560px] md:text-left md:text-[56px] md:leading-[56px] md:tracking-[-1.96px]",
            )}
          >
            <Link to="/title/$id" params={{ id: show.id }} className="rounded-md">
              {show.name}
            </Link>
          </h2>
        )}

        {/* Meta row: age . year . kind . genres . episodes */}
        <div className="flex flex-wrap items-center justify-center text-[3.2vw] text-white/80 md:justify-start md:text-sm">
          {meta.map((item, i) => (
            <span key={`${item}-${i}`} className="flex items-center whitespace-nowrap">
              {i > 0 && <span className="mx-1 text-white/40 md:mx-2">&middot;</span>}
              {item}
            </span>
          ))}
        </div>

        {/* Synopsis (desktop only, up to 3 lines) */}
        {show.synopsis ? (
          <p className="hidden max-w-[420px] text-base leading-relaxed text-white/70 md:line-clamp-3">{show.synopsis}</p>
        ) : null}

        {/* Action buttons */}
        <div className="flex w-full items-center justify-center gap-3 md:w-auto md:justify-start">
          {/* Play */}
          <button
            type="button"
            onClick={() => void navigate({ to: "/title/$id", params: { id: show.id }, search: { play: true } })}
            className={cn(
              "flex items-center justify-center gap-2.5 rounded-lg bg-white font-semibold text-[#0f0f0f]",
              "h-[10.667vw] px-[5.333vw] text-[4.267vw]",
              "md:h-11 md:px-[22px] md:text-[15px]",
              "transition-[background-color,color,transform] duration-150 hover:bg-white/90 active:scale-[0.97]",
            )}
          >
            <PlayGlyph size={22} className="size-[4.267vw] md:size-[22px]" />
            Play
          </button>

          {/* More info (desktop only) */}
          <Link
            to="/title/$id"
            params={{ id: show.id }}
            className={cn(
              "hidden items-center gap-2.5 rounded-lg font-semibold text-white md:flex",
              "h-11 px-[22px] text-[15px]",
              "bg-[rgba(109,109,110,0.7)]",
              "transition-[background-color,color,transform] duration-150",
              "hover:bg-[rgba(109,109,110,0.5)] active:scale-[0.97]",
            )}
          >
            <Icon name="info" size={22} />
            More info
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Bar-shaped slide indicators with an autoplay progress fill and a pause toggle. */
function DotIndicators({
  count,
  index,
  go,
  autoplay,
  userPaused,
  togglePause,
  label,
}: {
  count: number;
  index: number;
  go: (i: number) => void;
  autoplay: boolean;
  userPaused: boolean;
  togglePause: () => void;
  label: string;
}) {
  return (
    <div className="absolute bottom-[2vw] left-1/2 z-[5] flex -translate-x-1/2 items-center gap-1 md:bottom-12 md:left-auto md:right-24 md:translate-x-0 md:gap-2">
      {/* Bar indicators */}
      <div role="tablist" aria-label={label} className="flex items-center gap-1">
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`${i + 1}`}
            onClick={() => go(i)}
            className="group flex h-6 items-center"
            style={{
              width: i === index ? 46 : 24,
              transition: "width 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <span
              className={cn(
                "relative block h-1 w-full overflow-hidden rounded",
                i === index ? "bg-white/30" : "bg-white/40 group-hover:bg-white/60",
              )}
            >
              {i === index && (
                <span
                  key={`progress-${index}`}
                  className="absolute inset-0 rounded bg-white"
                  style={{
                    transformOrigin: "left",
                    animation: `heroProgress ${AUTOPLAY_MS}ms linear forwards`,
                    animationPlayState: autoplay ? "running" : "paused",
                  }}
                />
              )}
            </span>
          </button>
        ))}
      </div>

      {/* Pause/play toggle — right of indicators, matches movy.sx */}
      <button
        type="button"
        aria-label={userPaused ? "Play" : "Pause"}
        onClick={togglePause}
        className="hidden size-9 items-center justify-center rounded-full border border-white/40 text-white/70 transition-colors duration-200 hover:border-white/70 hover:text-white md:grid"
      >
        <Icon name={userPaused ? "play" : "pause"} size={16} />
      </button>
    </div>
  );
}

function HeroSkeleton() {
  return (
    <div aria-hidden className="relative w-full bg-[#0f0f0f]">
      <div className="w-full pt-[122.667%] md:pt-[53.4vw]" />
      <div className="absolute inset-x-0 bottom-[8vw] flex flex-col items-center gap-[4.267vw] md:bottom-[15%] md:left-24 md:items-start md:gap-4">
        <Skeleton className="h-[6.4vw] w-[60vw] rounded-lg md:h-14 md:w-[480px]" />
        <Skeleton className="h-4 w-[40vw] rounded md:h-5 md:w-[200px]" />
        <Skeleton className="hidden h-16 w-[420px] rounded md:block" />
        <div className="flex gap-3">
          <Skeleton className="h-[10.667vw] w-[32vw] rounded-lg md:h-11 md:w-[120px]" />
          <Skeleton className="hidden h-11 w-[160px] rounded-lg md:block" />
        </div>
      </div>
    </div>
  );
}
