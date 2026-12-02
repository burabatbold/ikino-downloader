import { Link, useRouter, type LinkProps } from "@tanstack/react-router";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";
import { Icon } from "./icon";

/** Pops, or goes home when the page was opened directly (popOrHome). */
export function useBack() {
  const router = useRouter();
  return () => {
    if (window.history.length > 1 && window.history.state?.__TSR_index > 0) router.history.back();
    else void router.navigate({ to: "/home", replace: true });
  };
}

/** The reference's 48px round back button: white 10% fill. Frosted over imagery. */
export function BackButton({ onClick, className, label = "Буцах" }: { onClick?: () => void; className?: string; label?: string }) {
  const back = useBack();
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick ?? back}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full border border-white/16 bg-white/10 text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20 active:scale-95 md:size-12",
        className,
      )}
    >
      <Icon name="back" size={24} />
    </button>
  );
}

/** The nav bar under the status bar: back circle and a title (NavBar in account_widgets.dart). */
export function NavBar({ title, large, centered, onBack, right }: { title: string; large?: boolean; centered?: boolean; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="pt-safe">
      <div className="flex h-[60px] items-center gap-3.5 px-4 md:h-[72px] md:px-0">
        <BackButton onClick={onBack} />
        <h1 className={cn("min-w-0 flex-1 truncate", large ? "text-heading-m md:text-heading-l" : "text-heading-s", centered && "text-center")}>{title}</h1>
        {right ?? (centered ? <span className="size-11 md:size-12" /> : null)}
      </div>
    </header>
  );
}

/** Batubox `FilterPill`: a strong-border pill, solid white when selected. */
export function Chip({ selected, className, children, ...props }: ComponentProps<"button"> & { selected?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-[14px] font-semibold leading-5 transition-[background-color,color,border-color,transform] duration-200 ease-[var(--ease-standard)] active:scale-[0.97]",
        selected ? "border-white bg-white text-black" : "border-border-strong bg-transparent text-fg hover:border-white/50 hover:bg-white/6",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

const chipBase =
  "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-[14px] font-semibold leading-5 transition-[background-color,color,border-color,transform] duration-200 ease-[var(--ease-standard)] active:scale-[0.97]";
const chipIdle = "border-border-strong bg-transparent text-fg hover:border-white/50 hover:bg-white/6";

/** A chip that navigates (home filter row, search categories). */
export function ChipLink({ children, className, ...props }: LinkProps & { className?: string; children: ReactNode }) {
  return (
    <Link {...props} className={cn(chipBase, chipIdle, className)}>
      {children}
    </Link>
  );
}

/** A small tag chip: white for the highlighted one, white 15% for the rest. */
export function Tag({ highlighted, children }: { highlighted?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold leading-none",
        highlighted ? "bg-white text-black" : "bg-white/15 text-white",
      )}
    >
      {children}
    </span>
  );
}

/** "ИДЭВХТЭЙ ТӨХӨӨРӨМЖ": an 11px tracked uppercase label. */
export function SectionLabel({ children }: { children: string }) {
  return <p className="text-[11px] font-semibold uppercase leading-[1.4] tracking-[0.06em] text-white/45">{children}</p>;
}

/** #1C1C1F r16 container with 1px dividers between rows. */
export function CardGroup({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("divide-y divide-white/8 overflow-hidden rounded-2xl bg-card", className)}>{children}</div>;
}
