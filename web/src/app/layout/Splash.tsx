import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLatest, useReducedMotion } from "@/shared/lib/hooks";
import { RingSpinner, Wordmark } from "@/shared/ui/brand";

const HOLD = 450;
const REVEAL = 950;
const REST = 600;
const FADE = 250;

/**
 * Cold launch (splash_screen.dart): the red "B" holds, a left-to-right reveal grows it into "BI BOX", then it
 * rests. A click skips once the session is ready; if it still isn't, a ring spinner waits in the middle.
 */
export function Splash({ isReady, onFinish }: { isReady: boolean; onFinish: () => void }) {
  const reduced = useReducedMotion();
  const markRef = useRef<HTMLSpanElement>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const [sequenceDone, setSequenceDone] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const finish = useLatest(() => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(onFinish, FADE);
  });

  useLayoutEffect(() => {
    const el = fullRef.current;
    const mark = markRef.current;
    if (!el || !mark) return;
    let cancelled = false;
    let rest = 0;
    void document.fonts.ready.then(() => {
      if (cancelled) return;
      const full = el.getBoundingClientRect().width;
      const b = mark.getBoundingClientRect().width;
      const hidden = Math.max(0, full - b);
      if (reduced) {
        rest = window.setTimeout(() => setSequenceDone(true), REST);
        return;
      }
      const anim = el.animate(
        [
          { clipPath: `inset(-20% ${hidden}px -20% 0)`, transform: `translateX(${hidden / 2}px)` },
          { clipPath: `inset(-20% ${hidden}px -20% 0)`, transform: `translateX(${hidden / 2}px)`, offset: HOLD / (HOLD + REVEAL) },
          { clipPath: "inset(-20% 0px -20% 0)", transform: "translateX(0)" },
        ],
        { duration: HOLD + REVEAL, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "both" },
      );
      void anim.finished.then(() => {
        if (!cancelled) rest = window.setTimeout(() => setSequenceDone(true), REST);
      }, () => undefined);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(rest);
    };
  }, [reduced]);

  useEffect(() => {
    if (sequenceDone && isReady) finish.current();
  }, [sequenceDone, isReady, finish]);

  const waiting = sequenceDone && !isReady;
  return (
    <div
      aria-hidden={leaving}
      data-testid="splash"
      onClick={() => isReady && finish.current()}
      className="fixed inset-0 z-[100] grid place-items-center bg-black transition-opacity ease-out"
      style={{ opacity: leaving ? 0 : 1, transitionDuration: `${FADE}ms` }}
    >
      <div className="relative grid place-items-center">
        <div ref={fullRef} className="transition-opacity duration-250" style={{ opacity: waiting ? 0 : 1 }}>
          <span className="relative inline-flex">
            <span ref={markRef} aria-hidden className="pointer-events-none absolute left-0 top-0 font-display leading-none opacity-0" style={{ fontSize: 76, letterSpacing: 2 }}>
              B
            </span>
            <Wordmark size={76} tracking={2} />
          </span>
        </div>
        <div className="absolute transition-opacity duration-250" style={{ opacity: waiting ? 1 : 0 }}>
          {waiting ? <RingSpinner /> : null}
        </div>
      </div>
    </div>
  );
}
