import { Toaster as Sonner, toast as sonner } from "sonner";
import { Icon } from "./icon";

/** A short message in a floating pill above the tab bar (showToast in common.dart). */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      offset={{ bottom: 96 }}
      mobileOffset={{ bottom: 104 }}
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-[min(92vw,380px)] items-center gap-2.5 rounded-[14px] bg-elevated px-4 py-3 text-[14px] font-semibold leading-5 text-fg shadow-xl shadow-black/50",
        },
      }}
    />
  );
}

export function toast(message: string, opts: { error?: boolean } = {}) {
  sonner(message, {
    icon: opts.error ? <Icon name="alert" size={20} className="text-danger" /> : <Icon name="success" size={20} className="text-success" />,
  });
}
