import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { closeHoverPreview, EpisodeGrid, episodeNumberLabel, MemberStrip, isLocked, playLabel, primaryTarget, SeasonEpisodeList, wideArt, type Episode, type TitleDetail } from "@/features/catalog";
import { isSaved, library, resumeFor, useLibrary } from "@/features/library";
import { useIsMember, useSession } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { formatRuntime } from "@/shared/lib/format";
import { useReducedMotion } from "@/shared/lib/hooks";
import { useBack } from "@/shared/ui/controls";
import { BottomSheet, Dialog } from "@/shared/ui/dialog";
import { Icon, type IconName } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { toast } from "@/shared/ui/toaster";
import { usePlayback } from "../application/usePlayback";
import { headline, nextOf, previousOf } from "../domain/playback";
import { PlayerFrame, type FrameVariant } from "./PlayerFrame";

/**
 * The watch page. Cinema (films): the theatre player filling the window on any screen. Desktop reels: back button, the 9:16 player at full height, and a right panel with the breadcrumb,
 * episode title, synopsis, tags, actions and the episode grid; picking a tile swaps the episode in place.
 * Phones: the player full screen, swipe up or down for the next or previous episode, the grid in a bottom sheet.
 */
export function WatchView({
  detail,
  episodeId,
  autoplay,
  layout,
  onSelect,
}: {
  detail: TitleDetail;
  episodeId: string;
  autoplay: boolean;
  layout: "desktop" | "phone" | "cinema";
  /** Moves the page to another episode (the URL is the source of truth). */
  onSelect: (e: Episode) => void;
}) {
  const member = useIsMember();
  const signedIn = useSession().kind === "signedIn";
  const navigate = useNavigate();
  const back = useBack();
  const lib = useLibrary();
  const show = detail.title;
  const episodes = detail.episodes;
  const episode = episodes.find((e) => e.id === episodeId) ?? episodes[0]!;
  const [started, setStarted] = useState(autoplay);
  const [sheet, setSheet] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => closeHoverPreview(), []);
  useEffect(() => {
    if (autoplay) setStarted(true);
  }, [autoplay]);

  /** Locked episodes open the paywall for members-to-be; a visitor signs in first, in the player. */
  const pick = (e: Episode) => {
    if (signedIn && isLocked(e, member)) {
      void navigate({ to: "/paywall" });
      return;
    }
    setStarted(true);
    setSheet(false);
    if (e.id !== episode.id) onSelect(e);
  };

  const p = usePlayback({ videoRef, show, episodes, episode, started, onAdvance: pick });
  const target = primaryTarget(episodes, resumeFor(lib, show.id));
  const startEpisode = autoplay ? episode : (target?.episode ?? episode);

  const frame = (variant: FrameVariant) => (
    <PlayerFrame
      playback={p}
      videoRef={videoRef}
      show={show}
      episode={episode}
      variant={variant}
      poster={variant === "cinema" ? (episode.thumbUrl ?? wideArt(show)) : episode.thumbUrl && variant === "immersive" ? episode.thumbUrl : (show.posterUrl ?? show.backdropUrl)}
      startLabel={target && !autoplay ? playLabel(target) : "Үзэх"}
      startLocked={signedIn && isLocked(startEpisode, member)}
      onStart={() => pick(startEpisode)}
      onBack={back}
      onEpisodes={episodes.length > 1 ? () => setSheet(true) : undefined}
      onNext={pick}
    />
  );

  if (layout === "cinema") {
    return (
      <main data-testid="cinema-player" className="fixed inset-0 z-50 bg-black">
        {frame("cinema")}
        {episodes.length > 1 ? (
          <Dialog open={sheet} onOpenChange={setSheet}>
            <BottomSheet title={`Ангиуд · ${episodes.length}`}>
              <div className="overflow-y-auto px-4 pb-6 pt-3">
                {detail.seasons.length > 0 ? (
                  <SeasonEpisodeList
                    seasons={detail.seasons}
                    episodes={episodes}
                    currentId={episode.id}
                    playing={p.playing}
                    backdropUrl={show.backdropUrl}
                    rating={show.rating}
                    compact
                    onPick={pick}
                  />
                ) : (
                  <EpisodeGrid episodes={episodes} currentId={episode.id} playing={p.playing} member={member} onPick={pick} />
                )}
              </div>
            </BottomSheet>
          </Dialog>
        ) : null}
      </main>
    );
  }

  if (layout === "phone") {
    return (
      <SwipeEpisodes onNext={() => { const n = nextOf(episodes, episode); if (n) pick(n); }} onPrevious={() => { const prev = previousOf(episodes, episode); if (prev) pick(prev); }} episodeKey={episode.id}>
        {frame("immersive")}
        <Dialog open={sheet} onOpenChange={setSheet}>
          <BottomSheet title={`Ангиуд · ${episodes.length}`}>
            <div className="overflow-y-auto px-4 pb-6 pt-3">
              {detail.seasons.length > 0 ? (
                <SeasonEpisodeList
                  seasons={detail.seasons}
                  episodes={episodes}
                  currentId={episode.id}
                  playing={p.playing}
                  backdropUrl={show.backdropUrl}
                  rating={show.rating}
                  compact
                  onPick={pick}
                />
              ) : (
                <EpisodeGrid episodes={episodes} currentId={episode.id} playing={p.playing} member={member} onPick={pick} />
              )}
            </div>
          </BottomSheet>
        </Dialog>
      </SwipeEpisodes>
    );
  }

  const saved = isSaved(lib, show.id);
  const facts = [
    show.year ? String(show.year) : null,
    show.kind === "series" ? `${episodes.length} анги` : episodes[0]?.durationSec ? formatRuntime(episodes[0].durationSec) : null,
  ].filter(Boolean);
  return (
    <main className="flex h-[calc(100dvh-80px)] min-h-[480px]">
      <div className="relative flex min-w-0 flex-1 justify-center">
        <button
          type="button"
          aria-label="Буцах"
          data-pp="watch-back"
          onClick={back}
          className="absolute left-[30px] top-[30px] z-10 grid size-16 place-items-center rounded-full bg-white/10 text-white transition-colors duration-200 hover:bg-white/20"
        >
          <Icon name="back" size={27} />
        </button>
        <div className="h-full">{frame("framed")}</div>
      </div>
      <aside data-pp="watch-panel" className="h-full w-[480px] shrink-0 overflow-y-auto px-8 pb-8 pt-8 scrollbar-none">
        <nav aria-label="Байршил" data-pp="crumbs" className="flex items-start text-[14px] leading-[1.362] text-white/50">
          <Link to="/home" className="transition-colors hover:text-white/80">Нүүр</Link>
          <span aria-hidden className="mx-2">/</span>
          <span className="line-clamp-1 max-w-[180px] break-all">{show.name}</span>
          {show.kind === "series" ? (
            <>
              <span aria-hidden className="mx-2">/</span>
              <span className="line-clamp-1 max-w-[180px] break-all text-white/80">{episodeNumberLabel(episode.number)}</span>
            </>
          ) : null}
        </nav>
        <h1 className="mt-6 line-clamp-2 break-words text-[20px] font-bold leading-[1.35] text-white/90">{headline(show, episode)}</h1>
        {episode.synopsis || show.synopsis ? (
          <>
            <h2 data-pp="plot-heading" className="mt-6 line-clamp-2 text-[16px] font-normal leading-[1.375] text-white/90">
              Агуулга
            </h2>
            <Plot text={episode.synopsis || show.synopsis} />
          </>
        ) : null}
        {facts.length || show.ageLimit || show.genres.length ? (
          <div className="mt-[18px] flex flex-wrap gap-2">
            {facts.map((f) => (
              <TagChip key={f}>{f}</TagChip>
            ))}
            {show.ageLimit ? <TagChip>{show.ageLimit.endsWith("+") ? show.ageLimit : `${show.ageLimit}+`}</TagChip> : null}
            {show.genres.map((g) => (
              <TagChip key={g.id} to={g.id} label={g.name} />
            ))}
          </div>
        ) : null}
        <div className="mt-6 border-t border-white/20">
          <div className="grid h-[89px] grid-cols-3 items-center justify-items-center">
            <Action icon="bookmark" label={saved ? "Хадгалсан" : "Хадгалах"} active={saved} onClick={() => library.toggleSaved(show)} />
            <Action icon="share" label="Хуваалцах" onClick={() => void share(show.id, show.name)} />
            <Action icon="episodes" label={`${episodes.length} анги`} onClick={() => document.getElementById("episodes")?.scrollIntoView({ behavior: "smooth" })} />
          </div>
        </div>
        {signedIn && !member && episodes.some((e) => !e.isFree) ? <MemberStrip series={show.kind === "series"} className="mb-6" /> : null}
        <section id="episodes" data-pp="episodes" className="border-t border-white/20 pt-6">
          {episodes.length ? (
            detail.seasons.length > 0 ? (
              <SeasonEpisodeList
                seasons={detail.seasons}
                episodes={episodes}
                currentId={started ? episode.id : null}
                playing={p.playing}
                backdropUrl={show.backdropUrl}
                rating={show.rating}
                compact
                onPick={pick}
              />
            ) : (
              <EpisodeGrid episodes={episodes} currentId={started ? episode.id : null} playing={p.playing} member={member} onPick={pick} />
            )
          ) : (
            <p className="text-[16px] text-white/50">Ангиуд удахгүй нэмэгдэнэ</p>
          )}
        </section>
        {detail.related.length ? (
          <section aria-label="Төстэй" className="mt-10">
            <h2 className="mb-4 text-[18px] font-bold text-white/90">Төстэй</h2>
            <ul className="grid grid-cols-3 gap-3">
              {detail.related.slice(0, 6).map((t) => (
                <li key={t.id}>
                  <Link to="/title/$id" params={{ id: t.id }} className="group block">
                    <Img src={t.posterUrl} className="aspect-[3/4] rounded-xl" imgClassName="transition-transform duration-300 ease-[var(--ease-out)] group-hover:scale-105" />
                    <p className="mt-2 line-clamp-2 text-[13px] leading-[1.35] text-white/75 group-hover:text-white">{t.name}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </aside>
    </main>
  );
}

/** Three lines of plot; when it runs longer, "… дэлгэрэнгүй" sits at the end of the third line like the reference. */
function Plot({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !expanded) setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);
  return (
    <div className="relative mt-2">
      <p data-pp="plot" ref={ref} className={cn("text-[16px] leading-[22px] text-white/50", !expanded && "line-clamp-3")}>
        {text}
      </p>
      {overflows && !expanded ? (
        <span className="absolute bottom-0 right-0 bg-black pl-1 text-[16px] leading-[22px]">
          <span className="text-white/50">... </span>
          <button type="button" onClick={() => setExpanded(true)} className="text-white/80">
            дэлгэрэнгүй
          </button>
        </span>
      ) : null}
    </div>
  );
}

/** A 32px pill tag (white/10, white/70 text); genres link to their browse page. */
function TagChip({ children, to, label }: { children?: React.ReactNode; to?: string; label?: string }) {
  const className = "line-clamp-1 h-8 max-w-[300px] break-all rounded-full bg-white/10 px-4 text-[14px] leading-8 text-white/70 transition-colors duration-150 hover:bg-white/15";
  return to ? (
    <Link to="/browse" search={{ genre: to, heading: label }} data-pp="watch-tag" className={className}>
      {label}
    </Link>
  ) : (
    <span data-pp="watch-tag" className={className}>
      {children}
    </span>
  );
}

async function share(id: string, name: string) {
  const url = `${window.location.origin}/title/${id}`;
  try {
    if (navigator.share) await navigator.share({ title: name, url });
    else {
      await navigator.clipboard.writeText(url);
      toast("Холбоос хуулагдлаа");
    }
  } catch {
    // dismissed
  }
}

/** A solid 32px icon with its label under it (16px, white/70); active goes full white. */
function Action({ icon, label, active, onClick }: { icon: IconName; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      data-pp="watch-action"
      onClick={onClick}
      aria-pressed={active}
      className={cn("flex flex-col items-center transition-colors duration-150", active ? "text-white" : "text-white/70 hover:text-white")}
    >
      <Icon name={icon} size={32} weight="fill" className={cn(active && "animate-[pop_400ms_var(--ease-spring-bouncy)]")} />
      <span className="mt-1 whitespace-nowrap text-[16px] leading-[1.362]">{label}</span>
    </button>
  );
}

/**
 * Vertical swipe between episodes, like a short-drama feed: the picture follows the finger with resistance, and
 * a flick or a drag past a quarter of the screen moves on.
 */
function SwipeEpisodes({ children, onNext, onPrevious, episodeKey }: { children: React.ReactNode; onNext: () => void; onPrevious: () => void; episodeKey: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; x: number; t: number } | null>(null);
  const [dy, setDy] = useState(0);
  const [settling, setSettling] = useState(false);

  useEffect(() => {
    setDy(0);
    setSettling(false);
  }, [episodeKey]);

  return (
    <div
      ref={ref}
      className="fixed inset-0 z-50 touch-none overflow-hidden bg-black"
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (!t || e.touches.length > 1) return;
        if ((e.target as HTMLElement).closest("button, [role=slider], [role=dialog]")) return;
        start.current = { y: t.clientY, x: t.clientX, t: Date.now() };
      }}
      onTouchMove={(e) => {
        const s = start.current;
        const t = e.touches[0];
        if (!s || !t) return;
        const raw = t.clientY - s.y;
        if (Math.abs(t.clientX - s.x) > Math.abs(raw)) return;
        setDy(reduced ? 0 : raw * 0.6);
      }}
      onTouchEnd={(e) => {
        const s = start.current;
        start.current = null;
        const t = e.changedTouches[0];
        if (!s || !t) return;
        const raw = t.clientY - s.y;
        const velocity = Math.abs(raw) / Math.max(1, Date.now() - s.t);
        const h = window.innerHeight;
        setSettling(true);
        if (Math.abs(raw) > h / 4 || (velocity > 0.5 && Math.abs(raw) > 40)) {
          if (raw < 0) onNext();
          else onPrevious();
        }
        setDy(0);
      }}
    >
      <div
        className={cn("h-full w-full", settling && "transition-transform duration-300 ease-[var(--ease-out)]")}
        style={{ transform: `translateY(${dy}px)` }}
        onTransitionEnd={() => setSettling(false)}
      >
        {children}
      </div>
    </div>
  );
}
