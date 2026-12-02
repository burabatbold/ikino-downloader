import { useEffect } from "react";
import { useSignedInUser } from "@/features/session";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { toast } from "@/shared/ui/toaster";
import { useHomeSections } from "../application/queries";
import { ContinueWatchingRail } from "./ContinueWatching";
import { Hero } from "./Hero";
import { LandscapeRail, PopularGenresRail, RailSkeleton, Top10Rail } from "./Rail";

/**
 * Home: the hero billboard, "continue watching", then one rail per home section. The first section feeds the
 * hero; it gets no rail of its own unless it is the only one.
 */
export function HomePage() {
  const home = useHomeSections();
  const user = useSignedInUser();
  const sections = home.data;
  const firstName = user?.name?.trim().split(" ")[0] ?? null;
  const failedRefresh = home.isRefetchError && !!sections;
  useEffect(() => {
    if (failedRefresh) toast("Failed to refresh", { error: true });
  }, [failedRefresh]);

  const rails = sections ? (sections.length > 1 ? sections.slice(1) : sections) : null;
  return (
    <main className="pb-32 md:pb-24">
      {home.isError && !sections ? (
        <div className="pt-40">
          <ErrorView error={home.error} onRetry={() => void home.refetch()} />
        </div>
      ) : sections && sections.length === 0 ? (
        <div className="pt-40">
          <EmptyState
            icon="clips"
            title="No content available"
            message="New movies and shows coming soon."
            action={{ label: "Try again", onClick: () => void home.refetch() }}
          />
        </div>
      ) : (
        <>
          <Hero titles={sections?.[0]?.titles.slice(0, 8)} label={sections?.[0]?.name ?? ""} />
          <div className="relative z-10 mt-6 space-y-[72px] md:mt-16">
            <ContinueWatchingRail firstName={firstName} />
            {sections?.[0] ? <Top10Rail shows={sections[0].titles} /> : null}
            {rails
              ? rails.map((s) => (
                  <LandscapeRail key={s.id} title={s.name} shows={s.titles} more={{ to: "/browse", search: { section: s.id, heading: s.name } }} />
                ))
              : [0, 1].map((i) => <RailSkeleton key={i} />)}
            <PopularGenresRail />
          </div>
        </>
      )}
    </main>
  );
}

/** "Танд таалагдаж магадгүй": the first home rail, for empty and lost pages. */
export function MaybeYouLike() {
  const sections = useHomeSections().data;
  const shows = sections?.flatMap((s) => s.titles).slice(0, 16);
  if (!sections) return <RailSkeleton />;
  if (!shows?.length) return null;
  return <LandscapeRail title="You may also like" shows={shows} />;
}
