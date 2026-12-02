import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { isSaved, library, useLibrary } from "@/features/library";
import { useCanHover, useIsDesktop, useReducedMotion } from "@/shared/lib/hooks";
import { Icon, PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { toast } from "@/shared/ui/toaster";
import { metaLine, type Show } from "../domain/catalog";

type Target = { show: Show; rect: DOMRect };

/** One hover card for the whole page: a tiny store the poster cards write and the layer reads. */
const store = (() => {
  let target: Target | null = null;
  let timer = 0;
  const listeners = new Set<() => void>();
  const set = (t: Target | null) => {
    target = t;
    for (const l of listeners) l();
  };
  return {
    get: () => target,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    /** A 100ms rest, plus render and the first frame, matches the reference's ~135ms from pointer to card. */
    schedule(show: Show, el: HTMLElement) {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => set({ show, rect: el.getBoundingClientRect() }), 100);
    },
    cancel() {
      window.clearTimeout(timer);
    },
    close() {
      window.clearTimeout(timer);
      set(null);
    },
  };
})();

/**
 * Pointer handlers for a poster: a mouse on the desktop layout only. Touch taps go straight to the title, and the
 * phone layout's small posters, safe areas and tab bar leave no room for the card even under a mouse.
 */
export function usePosterHover(show: Show) {
  const canHover = useCanHover();
  const desktop = useIsDesktop();
  if (!canHover || !desktop) return {};
  return {
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") store.schedule(show, e.currentTarget);
    },
    onPointerLeave: () => store.cancel(),
    onPointerDown: () => store.cancel(),
  };
}

export const closeHoverPreview = () => store.close();

const DURATION = 300;
// CSS `ease-out`, the reference's curve for the card.
const EASE = "ease-out";
const PAD = 8;

export function HoverPreviewLayer() {
  const target = useSyncExternalStore(store.subscribe, store.get);
  const [shown, setShown] = useState<Target | null>(null);
  useEffect(() => {
    if (target) setShown(target);
  }, [target]);
  useEffect(() => {
    if (!target) return;
    const close = () => store.close();
    // The card lives in page coordinates, so page scrolling carries it along with its poster; a rail scrolling
    // sideways (or any other inner scroller) would leave it behind, so that closes it.
    const onScroll = (e: Event) => {
      if (e.target !== document && e.target !== document.documentElement) close();
    };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [target]);
  if (!shown) return null;
  return createPortal(
    <PreviewCard key={shown.show.id} target={shown} open={target?.show.id === shown.show.id} onGone={() => setShown(null)} />,
    document.body,
  );
}

/**
 * The reference's signature motion, matched to its measured geometry: a panel 32px wider than the poster whose art
 * (8px inset, bottom aligned with the poster) starts exactly over the poster and grows out of it over 300ms, while
 * the panel's blurred-poster backdrop and the details fade in.
 */
function PreviewCard({ target, open, onGone }: { target: Target; open: boolean; onGone: () => void }) {
  const { show, rect } = target;
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const lib = useLibrary();
  const saved = isSaved(lib, show.id);
  const [entered, setEntered] = useState(false);

  const width = Math.round(rect.width) + 4 * PAD;
  const artWidth = width - 2 * PAD;
  const artHeight = Math.round((artWidth * rect.height) / rect.width);
  const top = Math.max(88, rect.bottom - artHeight - PAD);
  const left = Math.min(Math.max(12, rect.left - 2 * PAD), document.documentElement.clientWidth - width - 12);
  // Page coordinates, captured once: the card scrolls with the page like the poster under it.
  const [scroll] = useState(() => ({ x: window.scrollX, y: window.scrollY }));
  // The scale origin that puts the shrunken art exactly on the poster, so the card grows out of it.
  const s = rect.width / artWidth;
  const origin = `${(rect.left - left - PAD * s) / (1 - s)}px ${(rect.top - top - PAD * s) / (1 - s)}px`;

  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (open) return;
    const id = window.setTimeout(onGone, reduced ? 0 : DURATION);
    return () => window.clearTimeout(id);
  }, [open, onGone, reduced]);

  const visible = entered && open;
  const grown = visible || reduced;
  const fade = { opacity: visible ? 1 : 0, transition: `opacity ${reduced ? 120 : DURATION}ms ${EASE}` };
  const scale = (delay = 0) => ({
    transformOrigin: origin,
    transform: grown ? "none" : `scale(${s})`,
    transition: reduced ? undefined : `transform ${DURATION}ms ${EASE} ${delay}ms`,
  });
  const share = async () => {
    const url = `${window.location.origin}/title/${show.id}`;
    try {
      if (navigator.share) await navigator.share({ title: show.name, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      // the share sheet was dismissed
    }
  };

  return (
    <div
      role="dialog"
      aria-label={show.name}
      onPointerLeave={() => store.close()}
      className="absolute z-[35]"
      style={{ top: top + scroll.y, left: left + scroll.x, width }}
    >
      <div
        aria-hidden
        data-pp="hc-backdrop"
        className="absolute inset-0 overflow-hidden rounded-[10px] border border-white/[0.06] bg-panel will-change-transform"
        style={{ ...scale(), opacity: visible ? 1 : 0, transition: reduced ? `opacity 120ms ${EASE}` : `transform ${DURATION}ms ${EASE}, opacity ${DURATION}ms ${EASE}` }}
      >
        {show.posterUrl ? <img src={show.posterUrl} alt="" className="size-full scale-[1.08] object-cover blur-2xl" /> : null}
        <div className="absolute inset-0 bg-black/30" />
      </div>
      <Link to="/title/$id" params={{ id: show.id }} onClick={() => store.close()} className="relative block will-change-transform" style={{ padding: PAD, paddingBottom: 0, ...scale(20) }} tabIndex={-1}>
        <div data-pp="hc-art" className="overflow-hidden rounded-[10px]" style={{ height: artHeight }}>
          <Img src={show.posterUrl} alt="" eager className="size-full" />
        </div>
      </Link>
      <div className="relative px-4 pb-4 pt-3">
        <h3 data-pp="hc-title" className="line-clamp-2 text-[14px] font-normal leading-[1.362] text-white/80">{show.name}</h3>
        <p data-pp="hc-meta" className="mt-2 truncate text-[12px] leading-[18px] text-white/50">{[metaLine(show), show.episodeCount ? `${show.episodeCount} episodes` : null].filter(Boolean).join(" ｜ ")}</p>
        <div data-pp="hc-details" style={fade}>
          {show.synopsis ? <p data-pp="hc-desc" className="mt-2 line-clamp-2 text-[12px] leading-[17px] text-white/50 min-[105rem]:text-[14px] min-[105rem]:leading-[19px]">{show.synopsis}</p> : null}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              aria-label="Play"
              data-pp="hc-play"
              onClick={() => {
                store.close();
                void navigate({ to: "/title/$id", params: { id: show.id }, search: { play: true } });
              }}
              className="grid size-12 place-items-center rounded-full bg-white text-black transition-colors duration-[160ms] ease-[cubic-bezier(0,0,0.58,1)] hover:bg-white/85"
            >
              <PlayGlyph size={20} />
            </button>
            <button
              type="button"
              aria-label={saved ? "Saved" : "Save"}
              aria-pressed={saved}
              onClick={() => library.toggleSaved(show)}
              data-pp="hc-icon"
              className="grid size-12 place-items-center rounded-full border border-white/15 bg-white/10 text-white/90 transition-colors duration-[160ms] ease-[cubic-bezier(0,0,0.58,1)] hover:bg-white/20"
            >
              <Icon name={saved ? "check" : "bookmark"} size={20} />
            </button>
            <button
              type="button"
              aria-label="Share"
              onClick={() => void share()}
              data-pp="hc-icon"
              className="grid size-12 place-items-center rounded-full border border-white/15 bg-white/10 text-white/90 transition-colors duration-[160ms] ease-[cubic-bezier(0,0,0.58,1)] hover:bg-white/20"
            >
              <Icon name="share" size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
