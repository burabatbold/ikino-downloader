import type { Show } from "@/features/catalog";

/** Where the viewer stopped in one episode. */
export type WatchProgress = {
  readonly episodeId: string;
  readonly episodeNumber: number;
  readonly episodeName: string;
  readonly thumbUrl: string | null;
  readonly title: Show;
  readonly positionSec: number;
  readonly durationSec: number;
  readonly updatedAt: Date;
};

export const fraction = (p: WatchProgress) => (p.durationSec <= 0 ? 0 : Math.min(1, Math.max(0, p.positionSec / p.durationSec)));

/** Past 95% counts as watched and leaves "Continue watching". */
export const isFinished = (p: WatchProgress) => fraction(p) >= 0.95;

export type Library = {
  /** Most recently saved first. */
  readonly saved: readonly Show[];
  readonly progress: ReadonlyMap<string, WatchProgress>;
};

/** One entry per title: its most recently watched, unfinished episode. */
export function continueWatching(lib: Library): WatchProgress[] {
  const latest = new Map<string, WatchProgress>();
  for (const p of lib.progress.values()) {
    const prev = latest.get(p.title.id);
    if (!prev || p.updatedAt > prev.updatedAt) latest.set(p.title.id, p);
  }
  return [...latest.values()]
    .filter((p) => !isFinished(p) && p.positionSec > 5)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

/** The episode to resume for a title, if any. */
export function resumeFor(lib: Library, titleId: string): WatchProgress | null {
  let best: WatchProgress | null = null;
  for (const p of lib.progress.values()) {
    if (p.title.id === titleId && (!best || p.updatedAt > best.updatedAt)) best = p;
  }
  return best;
}

export const isSaved = (lib: Library, titleId: string) => lib.saved.some((t) => t.id === titleId);
