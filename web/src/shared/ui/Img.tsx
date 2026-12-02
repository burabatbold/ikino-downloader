import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

/**
 * A lazy image in a box whose size is fixed by its parent, so nothing shifts while it loads. A plain surface
 * holds the space; a fresh download fades in, while an image the browser already has shows at once.
 */
export function Img({
  src,
  alt = "",
  className,
  imgClassName,
  eager,
  style,
  position,
  fallback,
}: {
  src: string | null | undefined;
  alt?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  style?: CSSProperties;
  position?: string;
  /** Drawn instead when the picture is missing or fails to load. */
  fallback?: ReactNode;
}) {
  const ref = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"loading" | "cached" | "loaded" | "failed">("loading");

  // Runs before paint, so a cached image (a hover card, a revisited page) never replays the fade.
  useLayoutEffect(() => {
    const el = ref.current;
    setState(el?.complete && el.naturalWidth > 0 ? "cached" : "loading");
  }, [src]);

  return (
    <div className={cn("relative overflow-hidden bg-skeleton", className)} style={style}>
      {src && state !== "failed" ? (
        <img
          ref={ref}
          src={src}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          onLoad={() => setState((s) => (s === "cached" ? s : "loaded"))}
          onError={() => setState("failed")}
          style={position ? { objectPosition: position } : undefined}
          className={cn(
            "absolute inset-0 size-full object-cover",
            state === "loaded" && "animate-[fade_300ms_var(--ease-decelerate)_both]",
            state === "loading" && "opacity-0",
            imgClassName,
          )}
        />
      ) : (
        fallback ?? null
      )}
    </div>
  );
}
