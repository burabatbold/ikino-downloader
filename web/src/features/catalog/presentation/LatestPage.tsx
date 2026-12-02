import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { formatRuntime } from "@/shared/lib/format";
import { Chip } from "@/shared/ui/controls";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { useLatestFeed } from "../application/queries";
import { episodeNumberLabel, episodeOwnName, wideArt, type LatestEpisode } from "../domain/catalog";
import { LoadMore } from "./feed";

export function FreeTag() {
  return <span className="inline-flex rounded bg-success/16 px-1.5 py-0.5 text-[10px] font-bold leading-[14px] text-success">Free</span>;
}

/** The "New" tab: every newly published episode, newest first. "Free" narrows it to episodes anyone can watch. */
export function LatestPage() {
  const [freeOnly, setFreeOnly] = useState(false);
  const feed = useLatestFeed(freeOnly);
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <main className="pb-32 md:pb-24">
      <div className="mx-auto max-w-[1200px] px-4 pt-2 md:px-(--gutter) md:pt-6">
        <h1 className="text-heading-l md:text-[32px] md:leading-10">New Episodes</h1>
        <p className="mt-1 text-[13px] leading-[1.4] text-fg-2 md:text-[15px]">Recently added episodes</p>
        <div className="mt-3 flex gap-2 md:mt-5">
          <Chip selected={!freeOnly} onClick={() => setFreeOnly(false)}>
            All
          </Chip>
          <Chip selected={freeOnly} onClick={() => setFreeOnly(true)}>
            Free
          </Chip>
        </div>
        <div className="mt-5 md:mt-7">
          {feed.isPending ? (
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
              {Array.from({ length: 9 }, (_, i) => (
                <Skeleton key={i} className="h-[92px] rounded-xl md:h-[112px] md:rounded-2xl" />
              ))}
            </div>
          ) : feed.isError && !items.length ? (
            <ErrorView className="pt-12" error={feed.error} onRetry={() => void feed.refetch()} />
          ) : !items.length ? (
            <EmptyState className="pt-12" icon="latest" title={freeOnly ? "No free episodes" : "No new episodes"} message="New episodes will appear here when added." />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
                {items.map((item, i) => (
                  <li key={item.episode.id} className="animate-rise" style={{ animationDelay: `${Math.min(i % 20, 6) * 50}ms` }}>
                    <EpisodeCard item={item} />
                  </li>
                ))}
              </ul>
              <LoadMore hasMore={!!feed.hasNextPage} loading={feed.isFetchingNextPage} failed={feed.isFetchNextPageError} onMore={() => void feed.fetchNextPage()} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function EpisodeCard({ item }: { item: LatestEpisode }) {
  const { episode, title } = item;
  const own = episodeOwnName(episode);
  const number = episodeNumberLabel(episode.number);
  const duration = episode.durationSec === null ? null : formatRuntime(episode.durationSec);
  return (
    <Link
      to="/watch/$episodeId"
      params={{ episodeId: episode.id }}
      className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-surface p-2.5 transition-[background-color,border-color,transform] duration-200 hover:border-border-strong hover:bg-[#232326] active:scale-[0.99] md:rounded-2xl md:p-3"
    >
      <div className="relative h-[72px] w-32 shrink-0 overflow-hidden rounded-md md:h-[86px] md:w-[152px] md:rounded-lg">
        <Img src={episode.thumbUrl ?? wideArt(title)} className="absolute inset-0" />
        <span className="absolute left-1/2 top-1/2 grid size-[30px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/70 bg-black/50 transition-transform duration-200 group-hover:scale-110">
          <PlayGlyph size={14} />
        </span>
        {duration ? <span className="absolute bottom-1 right-1 rounded-[3px] bg-black/70 px-1 text-[10px] font-semibold leading-4">{duration}</span> : null}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate text-[15px] font-semibold">{title.name}</p>
        <p className="line-clamp-2 text-caption text-fg-2">{own ? `${number} · ${own}` : number}</p>
        {episode.isFree ? <FreeTag /> : null}
      </div>
    </Link>
  );
}
