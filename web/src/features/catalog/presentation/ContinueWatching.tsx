import { Link } from "@tanstack/react-router";
import { continueWatching, fraction, library, useLibrary, type WatchProgress } from "@/features/library";
import { formatRuntime } from "@/shared/lib/format";
import { Icon, PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { toast } from "@/shared/ui/toaster";
import { Tooltip } from "@/shared/ui/tooltip";
import { episodeNumberLabel, isSeries, wideArt } from "../domain/catalog";
import { Rail } from "./Rail";

function subtitleOf(p: WatchProgress): string {
  if (isSeries(p.title)) return episodeNumberLabel(p.episodeNumber);
  const left = Math.round(p.durationSec - p.positionSec);
  return `${formatRuntime(left < 60 ? 60 : left)} remaining`;
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-[3px] w-full bg-white/30">
      <div className="h-full bg-white" style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }} />
    </div>
  );
}

function remove(p: WatchProgress) {
  library.removeFromContinue(p.title.id);
  toast(`Removed "${p.title.name}"`);
}

/** "Нэр, үргэлжлүүлэн үзэх" and a poster rail with a play badge and a progress bar on each card. */
export function ContinueWatchingRail({ firstName }: { firstName: string | null }) {
  const items = continueWatching(useLibrary());
  if (!items.length) return null;
  const name = firstName?.trim() ?? "";
  return (
    <div className="animate-rise">
      <Rail title={name ? `Continue watching for ${name}` : "Continue watching"}>
        {items.map((p) => (
          <div key={p.title.id} className="group/card relative w-(--poster-w) shrink-0 snap-start">
            <Link to="/watch/$episodeId" params={{ episodeId: p.episodeId }} className="block rounded-2xl" aria-label={`${p.title.name}, ${subtitleOf(p)}`}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl transition-transform duration-150 active:scale-[0.98]">
                <Img src={p.title.posterUrl ?? p.thumbUrl ?? wideArt(p.title)} className="absolute inset-0" />
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(0deg,rgba(0,0,0,0.6),rgba(0,0,0,0))]" />
                <span className="absolute left-1/2 top-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/60 bg-black/50 text-white transition-transform duration-200 group-hover/card:scale-110">
                  <PlayGlyph size={18} />
                </span>
                <span className="absolute inset-x-2 bottom-2.5 truncate text-[11px] font-medium text-white/85">{subtitleOf(p)}</span>
                <div className="absolute inset-x-0 bottom-0">
                  <ProgressBar value={fraction(p)} />
                </div>
              </div>
              <p className="mt-2 line-clamp-1 text-[14px] font-semibold leading-5 md:text-[15px]">{p.title.name}</p>
            </Link>
            <button
              type="button"
              aria-label="Remove from list"
              onClick={() => remove(p)}
              className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/60 text-white opacity-100 backdrop-blur-sm transition-opacity duration-150 hover:bg-black/85 focus-visible:opacity-100 md:opacity-0 md:group-hover/card:opacity-100"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </Rail>
    </div>
  );
}

/** The top bar's history button: the same list in a popover. */
export function ContinueWatchingPopover() {
  const items = continueWatching(useLibrary());
  return (
    <Popover>
      <Tooltip label="Continue watching">
        <PopoverTrigger aria-label="Continue watching" data-pp="nav-icon" className="rounded-full text-white transition-opacity duration-200 hover:opacity-80 data-[state=open]:opacity-100">
          <Icon name="history" size={32} />
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[360px]">
        <p className="px-2 pb-2 pt-1 text-heading-s">Continue watching</p>
        {items.length === 0 ? (
          <p className="px-2 pb-3 text-body-m text-fg-2">No content available</p>
        ) : (
          <ul className="max-h-[420px] overflow-y-auto">
            {items.slice(0, 8).map((p) => (
              <li key={p.title.id}>
                <Link
                  to="/watch/$episodeId"
                  params={{ episodeId: p.episodeId }}
                  className="flex items-center gap-3 rounded-xl p-2 transition-colors duration-150 hover:bg-white/8"
                >
                  <div className="relative h-[72px] w-[54px] shrink-0 overflow-hidden rounded-lg">
                    <Img src={p.title.posterUrl ?? p.thumbUrl} className="absolute inset-0" />
                    <div className="absolute inset-x-0 bottom-0">
                      <ProgressBar value={fraction(p)} />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold">{p.title.name}</p>
                    <p className="text-caption text-fg-3">{subtitleOf(p)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
