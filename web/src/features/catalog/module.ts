import type { CatalogRepository } from "./domain/ports";
import { supabaseCatalog } from "./infrastructure/supabaseCatalog";
import { fetchMovyBrowse, fetchMovyDetail, fetchMovyEpisode, fetchMovyHome, fetchMovyPlay, fetchMovySearch } from "./infrastructure/movyApi";

export const catalog: CatalogRepository = {
  ...supabaseCatalog,
  homeSections: fetchMovyHome,
  browse: fetchMovyBrowse,
  titleDetail: fetchMovyDetail,
  episode: fetchMovyEpisode,
  play: fetchMovyPlay,
  search: fetchMovySearch,
};
