import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { isSaved, library, resumeFor, useLibrary } from "@/features/library";
import { useSession } from "@/features/session";
import { Icon, PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { ageLabel, isSeries, isLocked, wideArt, type CastMember, type Episode, type TitleDetail } from "../domain/catalog";
import { primaryTarget } from "../domain/playTarget";
import { MemberStrip, ResumeRow } from "./TitleDetailView";
import { Rail } from "./Rail";
import { SeasonEpisodeList } from "./SeasonEpisodeList";

function durationLabel(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export function CinemaTitleView({ detail, member, onPlay }: { detail: TitleDetail; member: boolean; onPlay: (e: Episode) => void }) {
  const lib = useLibrary();
  const signedIn = useSession().kind === "signedIn";
  const router = useRouter();
  const show = detail.title;
  const target = primaryTarget(detail.episodes, resumeFor(lib, show.id));
  const saved = isSaved(lib, show.id);
  const locked = signedIn && target ? isLocked(target.episode, member) : false;
  const anyLocked = detail.episodes.some((e) => !e.isFree);
  const film = show.kind === "film" ? detail.episodes[0] : undefined;
  const cast: readonly CastMember[] = detail.cast ?? [];
  const [trailerOpen, setTrailerOpen] = useState(false);

  const handlePlay = () => {
    if (target) onPlay(target.episode);
  };

  return (
    <>
      {trailerOpen && detail.trailerId ? (
        <TrailerPlayer trailerId={detail.trailerId} title={show.name} onClose={() => setTrailerOpen(false)} />
      ) : null}

      <main className="pb-20">
        {/* Full-bleed backdrop */}
        <section className="relative h-[calc(100dvh-200px)] overflow-hidden">
          <Img src={wideArt(show)} eager position="50% 25%" className="absolute inset-0 animate-[fade_700ms_var(--ease-out)_both]" />
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-b from-transparent to-[#0f0f0f]" />
          <button
            type="button"
            aria-label="Back"
            onClick={() => router.history.back()}
            className="absolute left-6 top-6 z-10 grid size-11 place-items-center rounded-full border border-white/[0.12] bg-black/40 text-white backdrop-blur-md transition-colors hover:bg-black/60"
          >
            <Icon name="caretLeft" size={20} />
          </button>
        </section>

        {/* Info section — pulled up to overlap backdrop */}
        <div className="relative z-10 -mt-44 space-y-4 px-(--gutter) pt-6">
          <h1 className="text-balance text-[clamp(32px,3.2vw,52px)] font-bold leading-[1.1]">{show.name}</h1>
          {/* Rating · Year · Duration · Age */}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px] text-white/80">
            {show.rating ? (
              <span className="flex items-center gap-1">
                <span className="text-[#E50914]">★</span>
                <span>{show.rating}</span>
              </span>
            ) : null}
            {show.rating ? <Dot /> : null}
            {show.year ? <span>{show.year}</span> : null}
            {show.year && film?.durationSec ? <Dot /> : null}
            {film?.durationSec ? <span>{durationLabel(film.durationSec)}</span> : null}
            {ageLabel(show) ? (
              <>
                <Dot />
                <span className="rounded-[4px] border border-white/30 px-1.5 py-[1px] text-[12px] font-semibold leading-[18px] text-white">{ageLabel(show)}</span>
              </>
            ) : null}
          </div>

          {/* Genre line */}
          {show.genres.length ? (
            <p className="text-[14px] text-white/50">
              {show.genres.map((g) => g.name).join(" · ")}
            </p>
          ) : null}

          {/* Synopsis */}
          {show.synopsis ? (
            <p className="max-w-[720px] text-[15px] leading-[1.6] text-white/70">{show.synopsis}</p>
          ) : null}

          {/* Buttons row */}
          <div className="flex items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handlePlay}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-8 text-[15px] font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              {locked ? <Icon name="lock" size={18} /> : <PlayGlyph size={18} />}
              Play
            </button>
            <button
              type="button"
              aria-label={saved ? "Saved" : "Add to List"}
              aria-pressed={saved}
              onClick={() => library.toggleSaved(show)}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#2a2a2a] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#353535]"
            >
              <Icon name={saved ? "check" : "plus"} size={18} />
              {saved ? "Saved" : "Add to List"}
            </button>
            {detail.trailerId ? (
              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#2a2a2a] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[#353535]"
              >
                <Icon name="play" size={18} />
                Trailer
              </button>
            ) : null}
          </div>

          {target?.kind === "resume" ? (
            <div className="max-w-[380px]">
              <ResumeRow progress={target.progress} series={false} />
            </div>
          ) : null}

          {!member && anyLocked ? <MemberStrip series={false} className="max-w-[560px]" /> : null}
        </div>

        {/* Cast section */}
        {cast.length > 0 ? (
          <section className="mt-10">
            <Rail title="Cast">
              {cast.map((c) => (
                <div key={c.id} className="w-[130px] shrink-0 snap-start">
                  <div className="aspect-square overflow-hidden rounded-[8px] bg-[#181818]">
                    {c.avatarUrl ? (
                      <img src={c.avatarUrl} alt="" draggable={false} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-white/20">
                        <Icon name="me" size={40} />
                      </div>
                    )}
                  </div>
                  <p className="mt-2 line-clamp-1 text-[14px] font-semibold text-white">{c.name}</p>
                  {c.character ? <p className="mt-0.5 line-clamp-2 text-[12px] text-white/50">{c.character}</p> : null}
                </div>
              ))}
            </Rail>
          </section>
        ) : null}

        {/* Episodes section for TV shows */}
        {isSeries(show) && detail.episodes.length > 0 ? (
          <section className="mt-10 px-(--gutter)">
            <SeasonEpisodeList
              seasons={detail.seasons}
              episodes={detail.episodes}
              currentId={null}
              playing={false}
              backdropUrl={show.backdropUrl}
              rating={show.rating}
              onPick={onPlay}
            />
          </section>
        ) : null}

        {/* You may like — landscape grid */}
        {detail.related.length ? (
          <section className="mt-10 px-(--gutter)">
            <h2 className="mb-5 text-[22px] font-semibold text-[#f2f2f2]">You may like</h2>
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
              {detail.related.map((s) => (
                <Link key={s.id} to="/title/$id" params={{ id: s.id }} draggable={false} className="group block">
                  <div className="relative aspect-video overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#181818] transition-[border-color] duration-250 group-hover:border-white/[0.22]">
                    <Img src={wideArt(s)} className="absolute inset-0" />
                  </div>
                  <h3 className="mt-2 line-clamp-1 text-[14px] font-normal text-white/80">{s.name}</h3>
                  <p className="mt-1 truncate text-[12px] text-white/50">
                    {[s.rating ? `★ ${s.rating}` : null, s.year, s.kind === "series" ? "Show" : "Movie"].filter(Boolean).join(" · ")}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}

function TrailerPlayer({ trailerId, title, onClose }: { trailerId: string; title: string; onClose: () => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <iframe
        src={`https://www.youtube.com/embed/${trailerId}?autoplay=1&rel=0&modestbranding=1`}
        title={title}
        allow="autoplay; encrypted-media; fullscreen"
        allowFullScreen
        className="absolute inset-0 h-full w-full"
      />
      <div className="absolute inset-x-0 top-0 z-10 flex h-16 items-center gap-3 bg-gradient-to-b from-black/80 to-transparent px-4" style={{ pointerEvents: "auto" }}>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="relative z-20 grid size-12 place-items-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
        >
          <Icon name="caretLeft" size={24} />
        </button>
        <p className="truncate text-[15px] font-semibold text-white">{title}</p>
      </div>
    </div>
  );
}

export function CinemaTitleSkeleton() {
  return (
    <main aria-hidden className="pb-20">
      <section className="relative h-[calc(100dvh-200px)] overflow-hidden">
        <Skeleton className="absolute inset-0 rounded-none" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-b from-transparent to-[#0f0f0f]" />
      </section>
      <div className="space-y-4 px-(--gutter) pt-6">
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-4 w-10 rounded" />
          <Skeleton className="h-4 w-10 rounded" />
          <Skeleton className="h-4 w-16 rounded" />
          <Skeleton className="h-5 w-9 rounded-[4px]" />
        </div>
        <Skeleton className="h-4 w-48 rounded" />
        <Skeleton className="h-[72px] max-w-[720px] rounded-lg" />
        <div className="flex items-center gap-3 pt-1">
          <Skeleton className="h-12 w-[130px] rounded-full" />
          <Skeleton className="h-12 w-[160px] rounded-full" />
        </div>
      </div>
      <div className="mt-10 px-(--gutter)">
        <Skeleton className="mb-4 h-5 w-12 rounded" />
        <div className="flex gap-3">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="w-[130px] shrink-0">
              <Skeleton className="aspect-square rounded-[8px]" />
              <Skeleton className="mt-2 h-3.5 w-4/5 rounded" />
              <Skeleton className="mt-1 h-3 w-3/5 rounded" />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-10 px-(--gutter)">
        <Skeleton className="mb-5 h-6 w-32 rounded" />
        <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i}>
              <Skeleton className="aspect-video rounded-[10px]" />
              <Skeleton className="mt-2 h-3.5 w-4/5 rounded" />
              <Skeleton className="mt-1 h-3 w-2/5 rounded" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

function Dot() {
  return <span aria-hidden className="size-[3px] rounded-full bg-white/40" />;
}
