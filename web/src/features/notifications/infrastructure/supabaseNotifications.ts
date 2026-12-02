import { rpc } from "@/shared/api/http";
import type { AppNotification } from "../domain/notification";

type Row = Record<string, unknown>;
const s = (v: unknown) => (typeof v === "string" ? v : null);

/** Newest first, the last 30 days, only the audiences the account is in. */
export async function fetchInbox(limit = 50): Promise<AppNotification[]> {
  const rows = (await rpc<Row[] | null>("my_notifications", { p_limit: limit })) ?? [];
  return rows.map((j) => {
    const titleId = s(j.title_id);
    return {
      id: String(j.id),
      title: s(j.title) ?? "",
      body: s(j.body) ?? "",
      createdAt: new Date(String(j.created_at)),
      linkedTitle: titleId
        ? {
            id: titleId,
            name: s(j.title_name) ?? "",
            kind: "series",
            synopsis: "",
            posterUrl: s(j.poster_url),
            backdropUrl: s(j.backdrop_url),
            logoUrl: null,
            ageLimit: null,
            year: null,
            episodeCount: null,
            genres: [],
            rating: null,
            badge: null,
            episodeCode: null,
            episodeAirDate: null,
          }
        : null,
    };
  });
}
