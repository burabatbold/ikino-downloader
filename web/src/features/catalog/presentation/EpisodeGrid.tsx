import { useState } from "react";
import { isLocked, type Episode } from "../domain/catalog";
import { cn } from "@/shared/lib/cn";
import { Icon } from "@/shared/ui/icon";

/** Three bars that bounce while the current episode plays (CSS, not an icon). */
export function Equalizer({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden className="flex h-2.5 items-end gap-[2px]">
      {[0, 180, 360].map((delay) => (
        <span
          key={delay}
          className={cn("h-full w-[2px] origin-bottom rounded-full bg-white", playing ? "animate-eq" : "scale-y-50")}
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * The reference's episode picker: range tabs of 50 ("1 - 50", "51 - 62") over a 6-column grid of 46px tiles with 6px
 * gaps. The current tile is tinted with an equaliser; tiles this viewer may not watch carry a tiny lock.
 */
export function EpisodeGrid({
  episodes,
  currentId,
  playing,
  member,
  onPick,
}: {
  episodes: readonly Episode[];
  currentId: string | null;
  playing: boolean;
  member: boolean;
  onPick: (e: Episode) => void;
}) {
  const tabs = ranges(episodes.length);
  const currentIndex = episodes.findIndex((e) => e.id === currentId);
  const [tab, setTab] = useState(Math.max(0, Math.floor(currentIndex / 50)));
  const range = tabs[tab] ?? tabs[0];
  const shown = range ? episodes.slice(range.from - 1, range.to) : [];
  return (
    <div>
      {tabs.length > 1 ? (
        <div role="tablist" className="mb-3 flex gap-6 overflow-x-auto scrollbar-none">
          {tabs.map((r, i) => (
            <button
              key={r.from}
              type="button"
              role="tab"
              data-pp="range-tab"
              aria-selected={i === tab}
              onClick={() => setTab(i)}
              className={cn(
                "shrink-0 text-[16px] leading-[22px] tabular-nums transition-colors duration-150",
                i === tab ? "font-bold text-white/80" : "font-normal text-white/50 hover:text-white/80",
              )}
            >
              {episodes[r.from - 1]?.number ?? r.from} - {episodes[r.to - 1]?.number ?? r.to}
            </button>
          ))}
        </div>
      ) : null}
      <ul className="grid grid-cols-6 gap-[6px]">
        {shown.map((e) => {
          const current = e.id === currentId;
          const locked = isLocked(e, member);
          return (
            <li key={e.id}>
              <button
                type="button"
                data-pp="tile"
                onClick={() => onPick(e)}
                aria-current={current ? "true" : undefined}
                aria-label={`Episode ${e.number}${locked ? ", Locked" : ""}`}
                className={cn(
                  "relative grid h-[46px] w-full place-items-center rounded-lg text-[14px] font-normal tabular-nums transition-colors duration-150",
                  current ? "bg-white/20 text-white" : "bg-white/10 text-white/80 hover:bg-white/15",
                )}
              >
                {e.number}
                {locked ? <Icon name="lock" size={12} weight="fill" className="absolute right-0.5 top-0.5 text-white/60" /> : null}
                {current ? (
                  <span className="absolute bottom-0.5 right-0.5 grid size-3 place-items-center">
                    <Equalizer playing={playing} />
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Episode ranges for the grid tabs: "1 - 50", "51 - 100"… */
function ranges(count: number, size = 50): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  for (let from = 1; from <= count; from += size) out.push({ from, to: Math.min(count, from + size - 1) });
  return out;
}
