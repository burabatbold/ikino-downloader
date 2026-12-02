import { cn } from "@/shared/lib/cn";

/** "BI BOX": "BI" in brand red, "BOX" in white, Bebas Neue. The only place red appears outside paying. */
export function Wordmark({ size = 28, tracking = 1, className }: { size?: number; tracking?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label="BI Box"
      className={cn("inline-block whitespace-nowrap font-display leading-none", className)}
      style={{ fontSize: size, letterSpacing: tracking }}
    >
      <span aria-hidden className="text-brand">BI</span>
      <span aria-hidden className="text-white"> BOX</span>
    </span>
  );
}

/** The red "B" mark used in tight spots. */
export function BrandMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <span role="img" aria-label="BI Box" className={cn("font-display leading-none text-brand", className)} style={{ fontSize: size }}>
      <span aria-hidden>B</span>
    </span>
  );
}

/** Batubox `Loader/GlowRing` in white around the mark: the player's buffering indicator, never a content loader. */
export function GlowRingLoader({ size = 88 }: { size?: number }) {
  return (
    <div role="status" aria-label="Ачаалж байна" className="relative grid place-items-center" style={{ width: size, height: size }}>
      <span
        aria-hidden
        className="absolute inset-[7%] animate-[spin_1s_linear_infinite] rounded-full"
        style={{
          background: "conic-gradient(from 0deg, transparent 15%, #fff)",
          WebkitMask: "radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))",
          mask: "radial-gradient(farthest-side, transparent calc(100% - 5px), #000 calc(100% - 4px))",
          filter: "drop-shadow(0 0 6px rgba(255,255,255,.55))",
        }}
      />
      <BrandMark size={size * 0.42} />
    </div>
  );
}

/** The 30px three-quarter ring the splash shows while the session restores. */
export function RingSpinner({ size = 30 }: { size?: number }) {
  return (
    <span
      role="status"
      aria-label="Ачаалж байна"
      className="inline-block animate-spin-fast rounded-full border-[3px] border-white/55 border-r-transparent"
      style={{ width: size, height: size }}
    />
  );
}
