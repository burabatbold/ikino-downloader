import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import { fraction, isSaved, library, resumeFor, useLibrary, type WatchProgress } from "@/features/library";
import { useSession } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { formatClock, formatRuntime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { BackButton } from "@/shared/ui/controls";
import { Icon, PlayGlyph, type IconName } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "@/shared/ui/toaster";
import { ageLabel, episodeNumberLabel, isLocked, wideArt, type Episode, type TitleDetail } from "../domain/catalog";
import { playLabel, primaryTarget } from "../domain/playTarget";
import { EpisodeGrid } from "./EpisodeGrid";
import { PosterRail } from "./Rail";
import { SeasonEpisodeList } from "./SeasonEpisodeList";

/**
 * The phone title page: the poster full-bleed under the name and facts, one white play button (with resume
 * progress), save / share / episodes, the plot and genres, then the episode grid (or a film's details) and
 * "Similar".
 */
export function TitleDetailView({ detail, member, onPlay }: { detail: TitleDetail; member: boolean; onPlay: (e: Episode) => void }) {
  const lib = useLibrary();
  const signedIn = useSession().kind === "signedIn";
  const show = detail.title;
  const series = show.kind === "series";
  const target = primaryTarget(detail.episodes, resumeFor(lib, show.id));
  const saved = isSaved(lib, show.id);
  const anyLocked = detail.episodes.some((e) => !e.isFree);
  // A visitor signs in at the player first; the lock is for accounts without a plan.
  const locked = signedIn && target ? isLocked(target.episode, member) : false;

  return (
    <main className="pb-16">
      <section className="relative">
        <div className="relative aspect-[4/5] w-full overflow-hidden sm:aspect-[16/10]">
          <Img src={show.posterUrl ?? wideArt(show)} eager position="50% 18%" className="absolute inset-0 animate-[fade_700ms_var(--ease-out)_both]" />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-b from-transparent via-black/70 to-black" />
        </div>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-4 pt-[calc(env(safe-area-inset-top)+6px)]">
          <BackButton />
          <button
            type="button"
            aria-label="Share"
            onClick={() => void share(show.id, show.name)}
            className="grid size-11 place-items-center rounded-full border border-white/16 bg-white/10 text-white backdrop-blur-md transition-colors duration-150 active:scale-95"
          >
            <Icon name="share" size={22} />
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 animate-rise space-y-2.5 px-4">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/60">{series ? "Series" : "Movie"}</p>
          <h1 className="text-balance text-[30px] font-bold leading-[1.15]">{show.name}</h1>
          <Meta detail={detail} />
        </div>
      </section>

      <div className="mt-5 animate-rise space-y-5 px-4 [animation-delay:80ms]">
        <div className="space-y-2.5">
          <Button block className="h-[52px] text-[16px]" disabled={!target} onClick={() => target && onPlay(target.episode)}>
            {locked ? <Icon name="lock" size={20} /> : <PlayGlyph size={20} />}
            {target ? playLabel(target) : "Play"}
          </Button>
          {target?.kind === "resume" ? <ResumeRow progress={target.progress} series={series} /> : null}
        </div>

        <div className="grid grid-cols-3 rounded-2xl bg-surface py-1">
          <Action icon={saved ? "check" : "plus"} label={saved ? "Saved" : "Save"} active={saved} onClick={() => library.toggleSaved(show)} />
          <Action icon="share" label="Share" onClick={() => void share(show.id, show.name)} />
          {series ? (
            <Action icon="episodes" label={`${detail.episodes.length} episodes`} onClick={() => document.getElementById("episodes")?.scrollIntoView({ behavior: "smooth", block: "start" })} />
          ) : (
            <Action icon="film" label={feature(detail)?.durationSec ? formatRuntime(feature(detail)!.durationSec!) : "Movie"} onClick={() => target && onPlay(target.episode)} />
          )}
        </div>

        {!member && anyLocked ? <MemberStrip series={series} /> : null}
        {show.synopsis ? <Synopsis text={show.synopsis} /> : null}
        {show.genres.length ? (
          <div className="flex flex-wrap gap-2">
            {show.genres.map((g) => (
              <Link
                key={g.id}
                to="/browse"
                search={{ genre: g.id, heading: g.name }}
                className="h-8 rounded-full bg-white/10 px-3.5 text-[13px] font-medium leading-8 text-white/80 transition-colors active:bg-white/20"
              >
                {g.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>

      {series ? (
        <section id="episodes" className="mt-9 scroll-mt-4 px-4">
          {detail.episodes.length === 0 ? (
            <>
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-[20px] font-bold">Episodes</h2>
              </div>
              <p className="text-body-m text-fg-2">Episodes coming soon</p>
            </>
          ) : detail.seasons.length > 0 ? (
            <SeasonEpisodeList
              seasons={detail.seasons}
              episodes={detail.episodes}
              currentId={target?.kind === "resume" ? target.episode.id : null}
              playing={false}
              backdropUrl={show.backdropUrl}
              rating={show.rating}
              compact
              onPick={onPlay}
            />
          ) : (
            <>
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="text-[20px] font-bold">Episodes</h2>
                {detail.episodes.length ? <span className="text-[13px] text-white/50">{freeLine(detail.episodes) ?? `${detail.episodes.length} episodes`}</span> : null}
              </div>
              <EpisodeGrid episodes={detail.episodes} currentId={target?.kind === "resume" ? target.episode.id : null} playing={false} member={member} onPick={onPlay} />
            </>
          )}
        </section>
      ) : (
        <FilmFacts detail={detail} className="mt-9 px-4" />
      )}

      {detail.related.length ? (
        <div className="mt-10">
          <PosterRail title="Similar" shows={detail.related} />
        </div>
      ) : null}
    </main>
  );
}

export const feature = (detail: TitleDetail) => (detail.title.kind === "film" ? detail.episodes[0] : undefined);

function freeLine(episodes: readonly Episode[]): string | null {
  const free = episodes.filter((e) => e.isFree);
  if (!free.length || free.length === episodes.length) return null;
  return free.length === 1 ? `${episodeNumberLabel(free[0]!.number)} free` : `${free.length} episodes free`;
}

/** Year, age pill, and the episode count or the film's runtime. */
export function Meta({ detail }: { detail: TitleDetail }) {
  const show = detail.title;
  const film = feature(detail);
  const length = show.kind === "series" ? (show.episodeCount === null ? null : `${show.episodeCount} episodes`) : film?.durationSec ? formatRuntime(film.durationSec) : null;
  const age = ageLabel(show);
  const parts = [show.year ? String(show.year) : null, length].filter(Boolean);
  return (
    <div className="flex flex-wrap items-center gap-2 text-[14px] text-white/75">
      {age ? <span className="rounded-md border border-white/30 px-1.5 py-[1px] text-[12px] font-semibold text-white">{age}</span> : null}
      {parts.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 || age ? <span aria-hidden className="size-1 rounded-full bg-white/40" /> : null}
          {p}
        </span>
      ))}
    </div>
  );
}

/** An icon over its label; `active` goes full white. */
function Action({ icon, label, active, onClick }: { icon: IconName; label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn("flex flex-col items-center gap-1 rounded-xl py-2.5 transition-colors duration-150 active:bg-white/8", active ? "text-white" : "text-white/75")}
    >
      <Icon name={icon} size={24} className={cn(active && "animate-[pop_400ms_var(--ease-spring-bouncy)]")} />
      <span className="text-[12px] font-medium">{label}</span>
    </button>
  );
}

/** A film's facts in a short list. */
export function FilmFacts({ detail, className }: { detail: TitleDetail; className?: string }) {
  const show = detail.title;
  const film = feature(detail);
  const rows = [
    ["Year", show.year ? String(show.year) : null],
    ["Duration", film?.durationSec ? formatRuntime(film.durationSec) : null],
    ["Genre", show.genres.map((g) => g.name).join(", ") || null],
    ["Age rating", ageLabel(show)],
  ].filter((r): r is [string, string] => !!r[1]);
  if (!rows.length) return null;
  return (
    <section className={className}>
      <h2 className="mb-3 text-[20px] font-bold">Details</h2>
      <dl className="divide-y divide-white/8 rounded-2xl bg-surface px-4">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 py-3 text-[14px]">
            <dt className="text-white/55">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export async function share(id: string, name: string) {
  const url = `${window.location.origin}/title/${id}`;
  try {
    if (navigator.share) await navigator.share({ title: name, url });
    else {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    }
  } catch {
    // the share sheet was dismissed
  }
}

export function ResumeRow({ progress, series }: { progress: WatchProgress; series: boolean }) {
  const left = `${formatClock(Math.max(0, progress.durationSec - progress.positionSec))} remaining`;
  return (
    <div className="flex items-center gap-3">
      <div className="h-[3px] flex-1 overflow-hidden rounded-sm bg-white/25">
        <div className="h-full bg-white" style={{ width: `${Math.max(2, fraction(progress) * 100)}%` }} />
      </div>
      <p className="shrink-0 text-[12px] font-medium text-white/60">{series ? `${episodeNumberLabel(progress.episodeNumber)} · ${left}` : left}</p>
    </div>
  );
}

/** A slim nudge for non-members. Red stays on the one pay button. */
export function MemberStrip({ series, className }: { series: boolean; className?: string }) {
  const pitch = series ? "Watch all episodes" : "Watch the full movie";
  return (
    <Link
      to="/paywall"
      aria-label={`${pitch}, subscribe`}
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-white/10 bg-surface py-2.5 pl-3.5 pr-2.5 transition-colors duration-150 hover:border-white/25 active:scale-[0.99]",
        className,
      )}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10">
        <Icon name="unlock" size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold">{pitch}</span>
        <span className="block text-[12px] text-white/55">All movies and shows with one plan</span>
      </span>
      <span className="rounded-full bg-brand px-3.5 py-[7px] text-[13px] font-bold">Subscribe</span>
    </Link>
  );
}

export function Synopsis({ text, lines = 3, className }: { text: string; lines?: number; className?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !expanded) setOverflows(el.scrollHeight > el.clientHeight + 1);
  }, [text, expanded]);
  return (
    <div className={className}>
      <p ref={ref} className="text-[14px] leading-[22px] text-white/80" style={expanded ? undefined : { display: "-webkit-box", WebkitLineClamp: lines, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
        {text}
      </p>
      {overflows || expanded ? (
        <button type="button" onClick={() => setExpanded((e) => !e)} className="mt-1 text-[13px] font-semibold text-white">
          {expanded ? "less" : "more"}
        </button>
      ) : null}
    </div>
  );
}

export function TitleDetailSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-[4/5] w-full rounded-none sm:aspect-[16/10]" />
      <div className="space-y-4 px-4 pt-5">
        <Skeleton className="h-[52px] rounded-full" />
        <Skeleton className="h-[68px] rounded-2xl" />
        <Skeleton className="h-3 rounded" />
        <Skeleton className="h-3 w-4/5 rounded" />
        <div className="grid grid-cols-6 gap-[6px] pt-6">
          {Array.from({ length: 18 }, (_, i) => (
            <Skeleton key={i} className="h-[46px] rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
