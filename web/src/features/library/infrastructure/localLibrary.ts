import type { Show } from "@/features/catalog";
import type { Library, WatchProgress } from "../domain/library";

type Row = Record<string, unknown>;

const s = (v: unknown): string | null => (typeof v === "string" ? v : null);

/** The on-disk snapshot of a Show, the same JSON as `Show.toSnapshot` in the Flutter app. */
function toSnapshot(t: Show): Row {
  return {
    id: t.id,
    name: t.name,
    kind: t.kind,
    description: t.synopsis,
    poster_url: t.posterUrl,
    backdrop_url: t.backdropUrl,
    logo_url: t.logoUrl,
    age_limit: t.ageLimit,
    year: t.year,
    episode_count: t.episodeCount,
    genres: t.genres,
  };
}

function fromSnapshot(j: Row): Show {
  return {
    id: String(j.id),
    name: s(j.name) ?? "",
    kind: j.kind === "film" ? "film" : "series",
    synopsis: s(j.description) ?? "",
    posterUrl: s(j.poster_url),
    backdropUrl: s(j.backdrop_url),
    logoUrl: s(j.logo_url),
    ageLimit: s(j.age_limit),
    year: typeof j.year === "number" ? j.year : null,
    episodeCount: typeof j.episode_count === "number" ? j.episode_count : null,
    genres: Array.isArray(j.genres) ? (j.genres as Row[]).map((g) => ({ id: String(g.id), name: String(g.name) })) : [],
    rating: typeof j.rating === "number" ? j.rating : null,
    badge: null,
    episodeCode: null,
    episodeAirDate: null,
  };
}

const progressToJson = (p: WatchProgress): Row => ({
  episode_id: p.episodeId,
  episode_number: p.episodeNumber,
  episode_name: p.episodeName,
  thumb_url: p.thumbUrl,
  title: toSnapshot(p.title),
  position: p.positionSec,
  duration: p.durationSec,
  updated_at: p.updatedAt.toISOString(),
});

const progressFromJson = (j: Row): WatchProgress => ({
  episodeId: String(j.episode_id),
  episodeNumber: Number(j.episode_number),
  episodeName: s(j.episode_name) ?? "",
  thumbUrl: s(j.thumb_url),
  title: fromSnapshot(j.title as Row),
  positionSec: Number(j.position),
  durationSec: Number(j.duration),
  updatedAt: new Date(String(j.updated_at)),
});

/**
 * My List and watch progress, kept in this browser (the backend has no tables for them), keyed per account so a
 * shared computer never mixes lists (library_store.dart). Each change publishes a new immutable snapshot.
 */
export class LocalLibrary {
  private owner = "anon";
  private snapshot: Library = { saved: [], progress: new Map() };
  private readonly listeners = new Set<() => void>();

  readonly getSnapshot = () => this.snapshot;
  readonly subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  switchOwner(userId: string | null) {
    this.owner = userId ?? "anon";
    const saved = this.read("saved", fromSnapshot);
    const progress = new Map(this.read("progress", progressFromJson).map((p) => [p.episodeId, p]));
    this.publish({ saved, progress });
  }

  toggleSaved(title: Show) {
    const { saved } = this.snapshot;
    const next = saved.some((t) => t.id === title.id) ? saved.filter((t) => t.id !== title.id) : [title, ...saved];
    this.write("saved", next.map(toSnapshot));
    this.publish({ ...this.snapshot, saved: next });
  }

  recordProgress(p: WatchProgress) {
    const progress = new Map(this.snapshot.progress).set(p.episodeId, p);
    this.write("progress", [...progress.values()].map(progressToJson));
    this.publish({ ...this.snapshot, progress });
  }

  removeFromContinue(titleId: string) {
    const progress = new Map([...this.snapshot.progress].filter(([, p]) => p.title.id !== titleId));
    this.write("progress", [...progress.values()].map(progressToJson));
    this.publish({ ...this.snapshot, progress });
  }

  private publish(next: Library) {
    this.snapshot = next;
    for (const l of this.listeners) l();
  }

  private key = (name: string) => `library.${this.owner}.${name}`;

  private read<T>(name: string, parse: (j: Row) => T): T[] {
    try {
      const raw = localStorage.getItem(this.key(name));
      return raw ? (JSON.parse(raw) as Row[]).map(parse) : [];
    } catch {
      return [];
    }
  }

  private write(name: string, value: unknown) {
    try {
      localStorage.setItem(this.key(name), JSON.stringify(value));
    } catch {
      // storage full or blocked: keep the in-memory copy
    }
  }
}
