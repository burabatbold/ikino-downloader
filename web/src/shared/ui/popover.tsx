import { Popover as P } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export const PopoverClose = P.Close;

export function PopoverContent({ className, sideOffset = 10, align = "end", ...props }: ComponentProps<typeof P.Content>) {
  return (
    <P.Portal>
      <P.Content
        sideOffset={sideOffset}
        align={align}
        className={cn(
          "z-[60] origin-[var(--radix-popover-content-transform-origin)] rounded-2xl bg-panel p-2 text-fg shadow-2xl shadow-black/60 outline-none",
          "data-[state=open]:animate-[tip-in_180ms_var(--ease-out)_both] data-[state=closed]:animate-[tip-out_120ms_var(--ease-out)_both]",
          className,
        )}
        {...props}
      />
    </P.Portal>
  );
}
