import { Navigate, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { CinemaTitleSkeleton, CinemaTitleView, formatOf, isLocked, primaryTarget, TitleDetailSkeleton, TitleDetailView, useEpisode, useTitleDetail, type Episode } from "@/features/catalog";
import { resumeFor, useLibrary } from "@/features/library";
import { useIsMember, useSession } from "@/features/session";
import { useIsDesktop } from "@/shared/lib/hooks";
import { BackButton } from "@/shared/ui/controls";
import { ErrorView } from "@/shared/ui/EmptyState";
import { GlowRingLoader } from "@/shared/ui/brand";
import { Skeleton } from "@/shared/ui/skeleton";
import { WatchView } from "./WatchView";

function WatchSkeleton() {
  return (
    <main aria-hidden className="flex gap-6 px-(--gutter) pt-2 lg:gap-10">
      <Skeleton className="size-12 rounded-full" />
      <Skeleton className="aspect-[9/16] h-[calc(100dvh-80px-32px)] min-h-[480px] rounded-2xl" />
      <div className="max-w-[440px] flex-1 space-y-4">
        <Skeleton className="h-3 w-40 rounded" />
        <Skeleton className="h-8 w-4/5 rounded-lg" />
        <Skeleton className="h-3 w-full rounded" />
        <Skeleton className="h-3 w-3/4 rounded" />
        <div className="grid grid-cols-6 gap-2 pt-6">
          {Array.from({ length: 24 }, (_, i) => (
            <Skeleton key={i} className="h-12 rounded-lg" />
          ))}
        </div>
      </div>
    </main>
  );
}

/**
 * A title. Films get their title page (wide art on desktop, the poster on phones) and play in the theatre player.
 * Series on desktop open the reel watch page straight away (the episode in `?ep`, else the one to resume), playing
 * once the viewer presses Үзэх or arrives with `?play`; phones get the detail page and open the full-screen reel.
 */
export function TitlePage() {
  const { id } = useParams({ from: "/shell/title/$id" });
  const { ep, play } = useSearch({ from: "/shell/title/$id" });
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const member = useIsMember();
  const signedIn = useSession().kind === "signedIn";
  const lib = useLibrary();
  const detail = useTitleDetail(id);

  if (detail.isError) {
    return (
      <main className="grid min-h-[70dvh] place-items-center">
        <div className="absolute left-4 top-[calc(env(safe-area-inset-top)+6px)] md:hidden">
          <BackButton />
        </div>
        <ErrorView error={detail.error} onRetry={() => void detail.refetch()} />
      </main>
    );
  }
  if (!detail.data) return desktop ? <CinemaTitleSkeleton /> : <TitleDetailSkeleton />;

  const d = detail.data;
  // Visitors go to the player, which asks them to sign in; accounts without a plan go to the paywall.
  const open = (e: Episode) =>
    signedIn && isLocked(e, member) ? void navigate({ to: "/paywall" }) : void navigate({ to: "/watch/$episodeId", params: { episodeId: e.id } });
  const cinema = formatOf(d.title) === "cinema";
  if (cinema && desktop && (play || ep) && d.episodes.length) {
    const start = ep ?? primaryTarget(d.episodes, resumeFor(lib, d.title.id))?.episode.id ?? d.episodes[0]!.id;
    return <Navigate to="/watch/$episodeId" params={{ episodeId: start }} replace />;
  }
  if (cinema && desktop) return <CinemaTitleView detail={d} member={member} onPlay={open} />;
  if (!desktop) return <TitleDetailView detail={d} member={member} onPlay={open} />;
  if (!d.episodes.length) {
    return (
      <main className="mx-auto max-w-xl px-6 pt-24 text-center">
        <h1 className="text-heading-l">{d.title.name}</h1>
        <p className="mt-3 text-body-m text-fg-2">Episodes coming soon</p>
      </main>
    );
  }
  const target = primaryTarget(d.episodes, resumeFor(lib, d.title.id));
  const autoplay = !!play || !!ep;
  const episodeId = ep ?? target?.episode.id ?? d.episodes[0]!.id;
  return (
    <WatchView
      key={d.title.id}
      detail={d}
      episodeId={episodeId}
      autoplay={autoplay}
      layout="desktop"
      onSelect={(e: Episode) => void navigate({ to: "/title/$id", params: { id }, search: { ep: e.id }, replace: true })}
    />
  );
}

/** The player for one episode: full screen on phones, the watch page on desktop. */
export function WatchPage() {
  const { episodeId } = useParams({ from: "/shell/watch/$episodeId" });
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const episode = useEpisode(episodeId);
  const detail = useTitleDetail(episode.data?.titleId ?? "");
  const ready = episode.data && detail.data && episode.data.titleId === detail.data.title.id;
  const error = episode.error ?? (episode.data ? detail.error : null);

  if (error) {
    return (
      <main className="fixed inset-0 z-50 grid place-items-center bg-black md:static md:min-h-[70dvh]">
        <div className="absolute left-4 top-[calc(env(safe-area-inset-top)+10px)]">
          <BackButton />
        </div>
        <ErrorView error={error} onRetry={() => void (episode.error ? episode.refetch() : detail.refetch())} />
      </main>
    );
  }
  if (!ready) {
    return desktop ? (
      <WatchSkeleton />
    ) : (
      <main className="fixed inset-0 z-50 grid place-items-center bg-black">
        <GlowRingLoader />
      </main>
    );
  }
  return (
    <WatchView
      key={detail.data.title.id}
      detail={detail.data}
      episodeId={episodeId}
      autoplay
      layout={formatOf(detail.data.title) === "cinema" ? "cinema" : desktop ? "desktop" : "phone"}
      onSelect={(e) => void navigate({ to: "/watch/$episodeId", params: { episodeId: e.id }, replace: true })}
    />
  );
}
