import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { GenreTags, MaybeYouLikeGrid } from "@/features/catalog";
import { useIsDesktop } from "@/shared/lib/hooks";
import { Icon } from "@/shared/ui/icon";
import { TopNav } from "./AppShell";

/** A lost link, laid out like the reference: illustration, one line, a wide search pill, genres, then suggestions. */
export function NotFound() {
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [q, setQ] = useState("");
  return (
    <div className="min-h-dvh bg-black">
      {desktop ? <TopNav pathname={pathname} /> : null}
      <main className="pb-32 pt-[46px]">
        <div className="flex flex-col items-center px-6 text-center">
          <div data-pp="nf-image" aria-hidden className="grid size-[200px] place-items-center">
            <Icon name="film" size={160} className="text-white/25" />
          </div>
          <h1 data-pp="nf-text" className="mt-2 text-[18px] font-semibold leading-[1.362] text-white/84">
            Энэ ангийг одоогоор үзэх боломжгүй.
          </h1>
          <form
            className="mt-12 w-[828px] max-w-full"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate({ to: "/search", search: { q: q.trim() || undefined } });
            }}
          >
            <label
              data-pp="nf-search"
              className="flex h-14 w-full items-center gap-3 rounded-[32px] border border-white/15 bg-white/10 px-6 focus-within:border-white/40"
            >
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Кино, цуврал хайх"
                className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-white/90 outline-none placeholder:text-white/50"
              />
              <button type="submit" aria-label="Хайх" className="text-white">
                <Icon name="search" size={24} />
              </button>
            </label>
          </form>
        </div>
        <div className="mt-16 space-y-16">
          <GenreTags />
          <MaybeYouLikeGrid />
        </div>
      </main>
    </div>
  );
}
