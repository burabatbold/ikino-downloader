import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";

/**
 * The Figma `Button`: pill radius, Montserrat Bold 15. Primary is white with black text; `pay` is brand red and is
 * the only red button in the app (paying).
 */
export const buttonVariants = cva(
  "relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full text-label font-bold outline-none transition-[background-color,color,opacity,transform] duration-150 ease-[var(--ease-standard)] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: "bg-white text-black hover:bg-white/85",
        secondary: "bg-elevated text-fg hover:bg-[#3a3a3d]",
        glass: "bg-white/16 text-fg backdrop-blur-md hover:bg-white/24",
        outline: "border-[1.5px] border-border-strong bg-transparent text-fg hover:bg-white/6",
        danger: "border-[1.5px] border-danger/60 bg-transparent text-danger hover:bg-danger/10",
        pay: "bg-brand text-white hover:bg-[#f6121e]",
        ghost: "bg-transparent text-fg hover:bg-white/8",
      },
      size: {
        lg: "h-[52px] px-6",
        md: "h-11 px-3.5",
        sm: "h-9 px-4 text-[13px]",
        icon: "size-12 p-0",
        iconSm: "size-10 p-0",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "primary", size: "lg", block: false },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean };

export function Button({ className, variant, size, block, asChild, loading, children, disabled, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <span aria-hidden className="size-4 animate-spin-fast rounded-full border-2 border-current border-r-transparent" /> : null}
          {children}
        </>
      )}
    </Comp>
  );
}
