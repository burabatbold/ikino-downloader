import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { catalog, episodeOwnName, type LatestEpisode } from "@/features/catalog";
import { cn } from "@/shared/lib/cn";
import { useIsDesktop } from "@/shared/lib/hooks";
import { attachStream } from "@/shared/lib/stream";
import { GlowRingLoader } from "@/shared/ui/brand";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { Icon, PlayGlyph } from "@/shared/ui/icon";

const useClipFeed = () =>
  useInfiniteQuery({
    queryKey: ["clips"],
    queryFn: ({ pageParam }) => catalog.latestEpisodes(pageParam, true),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

const label = (item: LatestEpisode) => {
  const own = episodeOwnName(item.episode);
  return `${item.episode.number}-р анги${own ? ` · ${own}` : ""}`;
};

/**
 * "Клип": a vertical feed of free episodes, one per screen, muted and looping (clips_screen.dart). Only the clip on
 * screen and its two neighbours hold a stream; the rest are released.
 */
export function ClipsPage() {
  const feed = useClipFeed();
  const desktop = useIsDesktop();
  const items = feed.data?.pages.flatMap((p) => p.items) ?? [];
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-index]").forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [items.length]);

  useEffect(() => {
    if (active >= items.length - 3 && feed.hasNextPage && !feed.isFetchingNextPage) void feed.fetchNextPage();
  }, [active, items.length, feed]);

  const go = (dir: 1 | -1) => {
    const el = scroller.current;
    if (el) el.scrollBy({ top: dir * el.clientHeight, behavior: "smooth" });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea")) return;
      if (e.key === "ArrowDown" || e.key === "j") (e.preventDefault(), go(1));
      if (e.key === "ArrowUp" || e.key === "k") (e.preventDefault(), go(-1));
      if (e.key === "m") setMuted((m) => !m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (feed.isPending) return <div className="grid h-dvh place-items-center bg-black md:h-[calc(100dvh-80px)]"><GlowRingLoader /></div>;
  if (feed.isError && !items.length) return <ErrorView className="pt-40" error={feed.error} onRetry={() => void feed.refetch()} />;
  if (!items.length) return <EmptyState className="pt-40" icon="clips" title="Клип алга" message="Үнэгүй клипүүд энд харагдана." />;

  return (
    <main className="relative bg-black">
      <div
        ref={scroller}
        className="h-dvh snap-y snap-mandatory overflow-y-auto overscroll-contain scrollbar-none md:h-[calc(100dvh-80px)]"
      >
        {items.map((item, i) => (
          <section key={item.episode.id} data-index={i} className="relative flex h-dvh snap-start snap-always items-center justify-center md:h-[calc(100dvh-80px)] md:py-4">
            <Clip item={item} live={Math.abs(i - active) <= 1} playing={i === active} muted={muted} desktop={desktop} />
          </section>
        ))}
      </div>
      <button
        type="button"
        aria-label={muted ? "Дуу нээх" : "Дуу хаах"}
        onClick={() => setMuted((m) => !m)}
        className="absolute right-4 top-[calc(env(safe-area-inset-top)+12px)] grid size-10 place-items-center rounded-full bg-black/50 backdrop-blur-md transition-transform active:scale-95 md:right-(--gutter) md:top-4 md:size-12"
      >
        <Icon name={muted ? "muted" : "volume"} size={20} />
      </button>
      <div className="absolute right-(--gutter) top-1/2 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button type="button" aria-label="Өмнөх" disabled={active === 0} onClick={() => go(-1)} className="grid size-12 place-items-center rounded-full border border-white/20 bg-white/10 transition-[background-color,opacity] hover:bg-white/20 disabled:opacity-30">
          <Icon name="caretLeft" size={20} className="rotate-90" />
        </button>
        <button type="button" aria-label="Дараагийн" disabled={active >= items.length - 1} onClick={() => go(1)} className="grid size-12 place-items-center rounded-full border border-white/20 bg-white/10 transition-[background-color,opacity] hover:bg-white/20 disabled:opacity-30">
          <Icon name="caretRight" size={20} className="rotate-90" />
        </button>
      </div>
    </main>
  );
}

type ClipPhase = "loading" | "ready" | "failed";

function Clip({ item, live, playing, muted, desktop }: { item: LatestEpisode; live: boolean; playing: boolean; muted: boolean; desktop: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<ClipPhase>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const v = video.current;
    if (!live || !v) return;
    let detach: (() => void) | null = null;
    let cancelled = false;
    setPhase("loading");
    catalog.play(item.episode.id).then(
      (access) => {
        if (!cancelled) detach = attachStream(v, access.streamUrl, { maxBufferLength: 10, onFatal: () => setPhase("failed") });
      },
      () => !cancelled && setPhase("failed"),
    );
    const onReady = () => setPhase("ready");
    v.addEventListener("loadeddata", onReady);
    return () => {
      cancelled = true;
      v.removeEventListener("loadeddata", onReady);
      detach?.();
    };
  }, [live, item.episode.id, attempt]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = muted;
    if (playing && phase === "ready") void v.play().catch(() => undefined);
    else v.pause();
  }, [playing, muted, phase]);

  return (
    <div className={cn("relative h-full overflow-hidden bg-black", desktop ? "aspect-[9/16] rounded-2xl" : "w-full")}>
      <video ref={video} muted loop playsInline preload="auto" className={cn("absolute inset-0 size-full", desktop ? "object-contain" : "object-cover")} />
      {phase === "loading" ? (
        <div className="absolute inset-0 grid place-items-center">
          <GlowRingLoader />
        </div>
      ) : null}
      {phase === "failed" ? (
        <div className="absolute inset-0 grid place-items-center text-center">
          <div className="flex flex-col items-center">
            <Icon name="alert" size={32} className="text-fg-2" />
            <p className="mt-2.5 text-heading-s">Тоглуулж чадсангүй</p>
            <p className="mt-1.5 text-body-m text-fg-2">Дахин оролдоно уу.</p>
            <button type="button" onClick={() => setAttempt((a) => a + 1)} className="mt-4 flex items-center gap-2 rounded-full bg-white/16 px-5 py-2.5 text-[14px] font-semibold">
              <Icon name="refresh" size={16} />
              Дахин оролдох
            </button>
          </div>
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[350px] bg-[linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,0.8))]" />
      <div className={cn("absolute left-4 right-20", desktop ? "bottom-6" : "bottom-[calc(env(safe-area-inset-bottom)+104px)]")}>
        <p className="line-clamp-2 text-heading-s">{item.title.name}</p>
        <p className="mt-1 truncate text-body-m text-fg-2">{label(item)}</p>
      </div>
      <Link
        to="/watch/$episodeId"
        params={{ episodeId: item.episode.id }}
        aria-label="Бүтэн ангиар үзэх"
        className={cn("absolute right-4 flex w-[60px] flex-col items-center gap-1.5", desktop ? "bottom-6" : "bottom-[calc(env(safe-area-inset-bottom)+104px)]")}
      >
        <span className="grid size-12 place-items-center rounded-full bg-white/16 backdrop-blur-md transition-transform active:scale-95">
          <PlayGlyph size={24} />
        </span>
        <span className="whitespace-pre-line text-center text-[10px] font-semibold leading-[1.3]">{"Бүтэн ангиар\nүзэх"}</span>
      </Link>
    </div>
  );
}
