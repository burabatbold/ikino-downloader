import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { library, useLibrary } from "@/features/library";
import { cn } from "@/shared/lib/cn";
import { Chip } from "@/shared/ui/controls";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import type { TitleKind } from "../domain/catalog";
import { posterGridClass } from "./PosterCard";

const filters: readonly [TitleKind | null, string][] = [
  [null, "All"],
  ["film", "Movies"],
  ["series", "Shows"],
];

/** Kind filter pills, a count line and a poster grid. Edit mode removes posters. */
export function SavedPage() {
  const { saved } = useLibrary();
  const navigate = useNavigate();
  const [kind, setKind] = useState<TitleKind | null>(null);
  const [editing, setEditing] = useState(false);
  const items = kind ? saved.filter((s) => s.kind === kind) : saved;

  return (
    <main className="mx-auto max-w-[1600px] px-4 pb-32 pt-2 md:px-(--gutter) md:pb-24 md:pt-6">
      <div className="flex items-center justify-between">
        <h1 className="text-heading-l md:text-[32px] md:leading-10">Saved</h1>
        {saved.length ? (
          <button
            type="button"
            onClick={() => setEditing((e) => !e)}
            className={cn("rounded-md p-1 text-[14px] font-semibold transition-colors duration-150", editing ? "text-white" : "text-fg-2 hover:text-white")}
          >
            {editing ? "Done" : "Edit"}
          </button>
        ) : null}
      </div>
      {!saved.length ? (
        <EmptyState
          className="pt-24"
          icon="saved"
          title="No saved titles"
          message="Save your favorite movies and shows to find them easily later."
          action={{ label: "Browse", onClick: () => void navigate({ to: "/home" }) }}
        />
      ) : (
        <>
          <div className="mt-4 flex gap-2">
            {filters.map(([k, label]) => (
              <Chip key={label} selected={kind === k} onClick={() => setKind(k)}>
                {label}
              </Chip>
            ))}
          </div>
          <p className="mt-4 text-caption text-fg-3">{items.length} titles · recently added first</p>
          <ul className={cn(posterGridClass, "mt-4")}>
            {items.map((s, i) => (
              <li key={s.id} className="animate-rise" style={{ animationDelay: `${(i % 9) * 40}ms` }}>
                {editing ? (
                  <button
                    type="button"
                    aria-label={`Remove ${s.name}`}
                    onClick={() => {
                      library.toggleSaved(s);
                      if (saved.length === 1) setEditing(false);
                    }}
                    className="relative block aspect-[3/4] w-full overflow-hidden rounded-2xl active:scale-[0.98]"
                  >
                    <Img src={s.posterUrl} className="absolute inset-0" />
                    <span className="absolute inset-0 grid place-items-center bg-black/45 animate-fade">
                      <span className="grid size-9 place-items-center rounded-full border border-white/60 bg-white/16">
                        <Icon name="close" size={20} />
                      </span>
                    </span>
                  </button>
                ) : (
                  <Link to="/title/$id" params={{ id: s.id }} className="relative block aspect-[3/4] overflow-hidden rounded-2xl transition-transform duration-150 active:scale-[0.98]">
                    <Img src={s.posterUrl} className="absolute inset-0" />
                  </Link>
                )}
                <p className="mt-2 line-clamp-2 text-[14px] font-semibold leading-5">{s.name}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
