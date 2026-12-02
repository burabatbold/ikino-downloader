import { Dialog as D } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = D.Title;
export const DialogDescription = D.Description;

function Overlay({ className, ...props }: ComponentProps<typeof D.Overlay>) {
  return (
    <D.Overlay
      className={cn(
        "fixed inset-0 z-50 bg-black/60 data-[state=closed]:animate-[fade_160ms_reverse_both] data-[state=open]:animate-fade",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Batubox's bottom sheet: #17171A, 24px top corners, a grab handle. Slides up from the bottom on phones and stays
 * docked to the bottom centre on wide screens. Permission prompts and confirmations use this, never a centred modal.
 */
export function BottomSheet({
  children,
  className,
  title,
  description,
  hideTitle,
  ...props
}: ComponentProps<typeof D.Content> & { title: ReactNode; description?: ReactNode; hideTitle?: boolean }) {
  return (
    <D.Portal>
      <Overlay />
      <D.Content
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[85dvh] w-full max-w-[560px] flex-col rounded-t-3xl bg-sheet pb-safe outline-none",
          "data-[state=open]:animate-[sheet-in_380ms_var(--ease-drawer)_both] data-[state=closed]:animate-[sheet-out_200ms_var(--ease-out)_both]",
          className,
        )}
        {...props}
      >
        <div aria-hidden className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/20" />
        <D.Title className={cn("px-5 pt-4 text-heading-s", hideTitle && "sr-only")}>{title}</D.Title>
        {description ? <D.Description className="sr-only">{description}</D.Description> : <D.Description className="sr-only" />}
        {children}
      </D.Content>
    </D.Portal>
  );
}

/**
 * A full-screen page on phones that slides up, and a centred card over a blurred backdrop on wide screens. For
 * flows that need the room (sign-in), not for confirmations, which stay bottom sheets.
 */
export function Modal({ children, className, title, description, ...props }: ComponentProps<typeof D.Content> & { title: string; description?: string }) {
  return (
    <D.Portal>
      <Overlay className="bg-black/75 md:backdrop-blur-sm" />
      <D.Content
        className={cn(
          "fixed inset-0 z-50 flex overflow-hidden bg-black outline-none",
          "data-[state=open]:animate-[sheet-in_420ms_var(--ease-drawer)_both] data-[state=closed]:animate-[sheet-out_220ms_var(--ease-out)_both]",
          "md:m-auto md:rounded-[28px] md:border md:border-white/10 md:shadow-[0_32px_96px_rgba(0,0,0,0.7)]",
          "md:data-[state=open]:animate-[tip-in_260ms_var(--ease-out)_both] md:data-[state=closed]:animate-[tip-out_160ms_var(--ease-out)_both]",
          className,
        )}
        {...props}
      >
        <D.Title className="sr-only">{title}</D.Title>
        <D.Description className="sr-only">{description ?? title}</D.Description>
        {children}
      </D.Content>
    </D.Portal>
  );
}
