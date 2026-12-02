import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { requestSignIn } from "@/features/auth";
import { useGenres } from "@/features/catalog";
import { useIsMember, useSignedInUser } from "@/features/session";
import { cn } from "@/shared/lib/cn";
import { useScrolledPast } from "@/shared/lib/hooks";
import { Wordmark } from "@/shared/ui/brand";
import { Chip, ChipLink } from "@/shared/ui/controls";
import { Icon } from "@/shared/ui/icon";

/** Folds the chip row away while scrolling down and brings it back on the way up, past a 20px run either way. */
function useFolded() {
  const [folded, setFolded] = useState(false);
  const last = useRef(0);
  const run = useRef(0);
  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      const dy = y - last.current;
      last.current = y;
      if (y < 58) {
        run.current = 0;
        setFolded(false);
        return;
      }
      if ((dy > 0 && run.current < 0) || (dy < 0 && run.current > 0)) run.current = 0;
      run.current += dy;
      if (run.current > 20) setFolded(true);
      else if (run.current < -20) setFolded(false);
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return folded;
}

/** Search, then the one account action that fits who is looking: sign in, get a plan, or the inbox. */
function Actions() {
  const user = useSignedInUser();
  const member = useIsMember();
  return (
    <div className="flex items-center gap-1">
      <Link to="/search" aria-label="Search" className="grid size-10 place-items-center rounded-full text-white transition-colors active:bg-white/10">
        <Icon name="search" size={24} />
      </Link>
      {user ? (
        <>
          {member ? null : (
            <Link to="/paywall" className="ml-1 inline-flex h-8 items-center rounded-full bg-brand px-3 text-[13px] font-semibold text-white active:scale-[0.97]">
              Subscribe
            </Link>
          )}
          <Link to="/notifications" aria-label="Notifications" className="grid size-10 place-items-center rounded-full text-white transition-colors active:bg-white/10">
            <Icon name="bell" size={24} />
          </Link>
        </>
      ) : (
        <button
          type="button"
          onClick={() => requestSignIn()}
          className="ml-1 inline-flex h-8 items-center rounded-full border border-white/35 px-3.5 text-[13px] font-semibold text-white transition-colors active:scale-[0.97] active:bg-white/10"
        >
          Sign in
        </button>
      )}
    </div>
  );
}

/**
 * The phone header on the browsing tabs: 56px, wordmark left and actions right. On Home it floats clear over the
 * hero with the genre chips under it; elsewhere it is pinned. Either way it frosts, with a hairline, once the page
 * scrolls under it, like the desktop bar.
 */
export function PhoneHeader({ overlay }: { overlay: boolean }) {
  const scrolled = useScrolledPast(8);
  const folded = useFolded();
  const genres = useGenres().data ?? [];
  return (
    <header
      className={cn(
        "inset-x-0 top-0 z-30 border-b pt-safe transition-[background-color,border-color,backdrop-filter] duration-300 ease-[var(--ease-decelerate)] md:hidden",
        overlay ? "fixed" : "sticky",
        scrolled ? "border-white/10 bg-bg/80 backdrop-blur-[20px]" : cn("border-transparent", overlay ? "bg-transparent" : "bg-bg"),
      )}
    >
      <div className="flex h-14 items-center justify-between pl-4 pr-2">
        <Link to="/home" aria-label="BI Box" className="rounded-md">
          <Wordmark size={30} tracking={1} />
        </Link>
        <Actions />
      </div>
      {overlay ? (
        <div
          className="grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-out)]"
          style={{ gridTemplateRows: folded ? "0fr" : "1fr", opacity: folded ? 0 : 1 }}
        >
          <div className="overflow-hidden">
            <div className="flex gap-2 overflow-x-auto px-4 pb-3 pt-1 scrollbar-none">
              <Chip selected onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
                All
              </Chip>
              <ChipLink to="/browse" search={{ kind: "series", heading: "Shows" }}>
                Shows
              </ChipLink>
              <ChipLink to="/browse" search={{ kind: "film", heading: "Movies" }}>
                Movies
              </ChipLink>
              {genres.map((g) => (
                <ChipLink key={g.id} to="/browse" search={{ genre: g.id, heading: g.name }}>
                  {g.name}
                </ChipLink>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
