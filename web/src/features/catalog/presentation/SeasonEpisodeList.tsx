import { useEffect, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import type { Episode, Season } from "../domain/catalog";

/** Format seconds into "Xh Ym" / "Ym". */
function durationLabel(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m} min`;
}

/**
 * Season-aware episode list matching movy.sx layout.
 * Used by both CinemaTitleView (title detail page) and WatchView (player sidebar / phone sheet).
 */
export function SeasonEpisodeList({
  seasons,
  episodes,
  currentId,
  playing,
  backdropUrl,
  rating,
  compact,
  onPick,
}: {
  seasons: readonly Season[];
  episodes: readonly Episode[];
  /** Currently playing episode id (highlighted). */
  currentId: string | null;
  playing: boolean;
  /** Fallback thumbnail for episodes without their own. */
  backdropUrl: string | null;
  /** Show-level rating for the badge. */
  rating: number | null;
  /** Compact mode for sidebar / sheet (narrower thumbnails, tighter spacing). */
  compact?: boolean;
  onPick: (e: Episode) => void;
}) {
  const [selectedSeason, setSelectedSeason] = useState(() => {
    if (!currentId) return seasons[0]?.number ?? 1;
    const current = episodes.find((e) => e.id === currentId);
    return current?.season ?? seasons[0]?.number ?? 1;
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Sync selected season when currentId changes (e.g. auto-advance to next season)
  useEffect(() => {
    if (!currentId) return;
    const current = episodes.find((e) => e.id === currentId);
    if (current && current.season !== selectedSeason) {
      setSelectedSeason(current.season);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  const seasonObj = seasons.find((s) => s.number === selectedSeason) ?? seasons[0];
  const seasonEpisodes = episodes.filter((e) => e.season === selectedSeason);

  // For single-season shows with no meaningful season data, skip the selector
  const showSeasonSelector = seasons.length > 0;

  return (
    <div>
      {showSeasonSelector ? (
        <div className="flex items-center justify-between">
          {/* Season dropdown trigger */}
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex items-center gap-2 text-left"
            >
              <div>
                <span className={cn("block font-semibold text-white", compact ? "text-[18px]" : "text-[22px]")}>
                  {seasonObj?.name ?? `Season ${selectedSeason}`}
                </span>
                <span className="block text-[13px] text-white/50">
                  {seasonObj?.episodeCount ?? seasonEpisodes.length} episodes
                </span>
              </div>
              <Icon
                name="caretDown"
                size={compact ? 16 : 18}
                className={cn("text-white/60 transition-transform duration-200", dropdownOpen && "rotate-180")}
              />
            </button>

            {/* Dropdown overlay */}
            {dropdownOpen ? (
              <div className="absolute left-0 top-full z-30 mt-2 min-w-[200px] overflow-hidden rounded-xl border border-white/[0.08] bg-[#1a1a1a] py-1 shadow-xl">
                {seasons.map((s) => (
                  <button
                    key={s.number}
                    type="button"
                    onClick={() => {
                      setSelectedSeason(s.number);
                      setDropdownOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-4 py-2.5 text-left text-[15px] transition-colors duration-100",
                      s.number === selectedSeason
                        ? "bg-white/10 text-white"
                        : "text-white/80 hover:bg-white/[0.06]",
                    )}
                  >
                    <span>{s.name}</span>
                    <span className="text-[13px] text-white/40">{s.episodeCount}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Episode list */}
      <ul className={cn("divide-y divide-white/[0.08]", showSeasonSelector && "mt-4")}>
        {seasonEpisodes.map((ep) => (
          <EpisodeRow
            key={ep.id}
            episode={ep}
            current={ep.id === currentId}
            playing={playing && ep.id === currentId}
            backdropUrl={backdropUrl}
            rating={rating}
            compact={compact}
            onPick={onPick}
          />
        ))}
      </ul>
    </div>
  );
}

function EpisodeRow({
  episode,
  current,
  playing,
  backdropUrl,
  rating,
  compact,
  onPick,
}: {
  episode: Episode;
  current: boolean;
  playing: boolean;
  backdropUrl: string | null;
  rating: number | null;
  compact?: boolean;
  onPick: (e: Episode) => void;
}) {
  const thumb = episode.thumbUrl ?? backdropUrl;
  const metaParts: string[] = [];
  if (episode.durationSec) metaParts.push(durationLabel(episode.durationSec));

  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(episode)}
        className={cn(
          "flex w-full items-center gap-3 text-left transition-colors duration-150",
          compact ? "py-3 px-1" : "py-4 px-2",
          current ? "bg-white/[0.06]" : "hover:bg-white/[0.04]",
        )}
      >
        {/* Episode number */}
        <span
          className={cn(
            "shrink-0 text-center font-medium tabular-nums",
            compact ? "w-8 text-[18px]" : "w-12 text-[22px]",
            current ? "text-white/70" : "text-white/40",
          )}
        >
          {episode.number}
        </span>

        {/* Thumbnail */}
        <div className={cn("relative shrink-0 overflow-hidden rounded-[6px]", compact ? "w-[120px]" : "w-[160px]")}>
          <div className="aspect-video">
            <Img src={thumb} className="absolute inset-0" />
          </div>
          {/* Rating badge */}
          {rating ? (
            <div className="absolute bottom-1 left-1 flex items-center gap-0.5 rounded-[3px] bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              <span className="text-white">★</span>
              <span>{rating.toFixed(1)}</span>
            </div>
          ) : null}
          {/* Playing indicator */}
          {playing ? (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <EqBars />
            </div>
          ) : null}
        </div>

        {/* Text content */}
        <div className="min-w-0 flex-1">
          <p className={cn("line-clamp-1 font-semibold text-white", compact ? "text-[14px]" : "text-[15px]")}>
            {episode.name}
          </p>
          {metaParts.length > 0 ? (
            <p className="mt-0.5 text-[13px] text-white/50">
              {metaParts.join(" · ")}
            </p>
          ) : null}
          {episode.synopsis ? (
            <p className={cn("mt-1 line-clamp-2 text-[13px] text-white/50", compact && "line-clamp-1")}>
              {episode.synopsis}
            </p>
          ) : null}
        </div>
      </button>
    </li>
  );
}

/** Equalizer bars for the currently playing episode. */
function EqBars() {
  return (
    <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
      {[0, 180, 360].map((delay) => (
        <span
          key={delay}
          className="h-full w-[2px] origin-bottom animate-eq rounded-full bg-white"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}
