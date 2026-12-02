import { useEffect, useState, useSyncExternalStore } from "react";
import { useSession } from "@/features/session";
import { Wordmark } from "@/shared/ui/brand";
import { BackButton } from "@/shared/ui/controls";
import { Dialog, DialogClose, Modal } from "@/shared/ui/dialog";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { CinematicBackdrop } from "./CinematicBackdrop";
import { CodeStep, PhoneStep } from "./steps";

/** What the visitor was about to do: the title they pressed play on, when there is one. */
export type SignInRequest = { title?: string; poster?: string | null };

const store = (() => {
  let request: SignInRequest | null = null;
  const listeners = new Set<() => void>();
  const set = (r: SignInRequest | null) => {
    request = r;
    for (const l of listeners) l();
  };
  return {
    get: () => request,
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    open: (r: SignInRequest = {}) => set(r),
    close: () => set(null),
  };
})();

/** Asks a visitor to sign in without leaving the page; once they do, whatever waited on the session carries on. */
export const requestSignIn = (r?: SignInRequest) => store.open(r);

/**
 * Sign-in over the current page. Wide screens get a split card: the title they wanted (or the poster wall) on the
 * left and the two steps on the right. Phones get it as a full screen. It closes itself once the session moves.
 */
export function SignInDialog() {
  const request = useSyncExternalStore(store.subscribe, store.get);
  const state = useSession();
  const [phone, setPhone] = useState<string | null>(null);

  useEffect(() => {
    if (request && state.kind !== "signedOut") store.close();
  }, [request, state.kind]);
  useEffect(() => {
    if (!request) setPhone(null);
  }, [request]);

  return (
    <Dialog open={!!request} onOpenChange={(open) => !open && store.close()}>
      {request ? (
        <Modal title="Sign in" className="md:h-[min(640px,calc(100dvh-48px))] md:w-[min(960px,calc(100vw-48px))]">
          <aside className="relative hidden w-[44%] shrink-0 md:block">
            <CinematicBackdrop contained />
            <div className="absolute inset-x-0 bottom-0 space-y-5 p-10">
              {request.poster ? <Img src={request.poster} eager className="aspect-[2/3] w-[132px] rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.6)]" /> : null}
              <Wordmark size={40} tracking={1.2} />
              <p className="max-w-[300px] text-[15px] font-medium leading-[1.5] text-white/80">
                {request.title ? `"${request.title}" and all other movies and shows, all in one place.` : "All movies and shows in one place."}
              </p>
            </div>
          </aside>
          <section className="relative flex min-w-0 flex-1 flex-col">
            <div className="md:hidden">
              <CinematicBackdrop contained dimmed />
            </div>
            <header className="relative flex h-[60px] shrink-0 items-center justify-between px-4 pt-safe md:h-auto md:px-8 md:pt-7">
              {phone ? <BackButton onClick={() => setPhone(null)} /> : <span className="size-11 md:size-12" />}
              <DialogClose
                aria-label="Close"
                className="grid size-11 place-items-center rounded-full border border-white/16 bg-white/10 text-white backdrop-blur-md transition-colors duration-150 hover:bg-white/20 active:scale-95 md:size-12"
              >
                <Icon name="close" size={22} />
              </DialogClose>
            </header>
            <div className="relative flex flex-1 flex-col justify-end overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+24px)] md:justify-center md:px-14 md:pb-12">
              <div key={phone ?? "phone"} className="animate-rise space-y-6">
                {phone ? (
                  <CodeStep phone={phone} onChangeNumber={() => setPhone(null)} />
                ) : (
                  <PhoneStep compact heading={request.title ? "Sign in to watch" : "Sign in"} onSent={setPhone} />
                )}
              </div>
            </div>
          </section>
        </Modal>
      ) : null}
    </Dialog>
  );
}
