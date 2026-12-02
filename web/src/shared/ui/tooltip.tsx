import { Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";

export const TooltipProvider = T.Provider;

export function Tooltip({ label, children, side = "bottom" }: { label: string; children: ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal>
        <T.Content
          side={side}
          sideOffset={8}
          className="z-[60] origin-[var(--radix-tooltip-content-transform-origin)] rounded-lg bg-panel px-2.5 py-1.5 text-caption text-fg shadow-lg data-[state=delayed-open]:animate-[tip-in_140ms_var(--ease-out)_both]"
        >
          {label}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
