import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { TitleKind } from "../domain/catalog";
import { catalog } from "../module";

export const catalogKeys = {
  home: ["catalog", "home"] as const,
  genres: ["catalog", "genres"] as const,
  title: (id: string) => ["catalog", "title", id] as const,
  episode: (id: string) => ["catalog", "episode", id] as const,
  latest: (freeOnly: boolean) => ["catalog", "latest", freeOnly] as const,
  browse: (kind: TitleKind | null, genreId: string | null) => ["catalog", "browse", kind, genreId] as const,
  search: (q: string) => ["catalog", "search", q] as const,
};

export const useHomeSections = () => useQuery({ queryKey: catalogKeys.home, queryFn: catalog.homeSections, staleTime: 60_000 });

export const useGenres = () => useQuery({ queryKey: catalogKeys.genres, queryFn: catalog.genres, staleTime: 10 * 60_000 });

export const useTitleDetail = (id: string) =>
  useQuery({ queryKey: catalogKeys.title(id), queryFn: () => catalog.titleDetail(id), staleTime: 60_000, enabled: id.length > 0 });

export const useEpisode = (id: string) =>
  useQuery({ queryKey: catalogKeys.episode(id), queryFn: () => catalog.episode(id), staleTime: 5 * 60_000 });

export const useLatestFeed = (freeOnly: boolean) =>
  useInfiniteQuery({
    queryKey: catalogKeys.latest(freeOnly),
    queryFn: ({ pageParam }) => catalog.latestEpisodes(pageParam, freeOnly),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

export const useBrowseFeed = (kind: TitleKind | null, genreId: string | null) =>
  useInfiniteQuery({
    queryKey: catalogKeys.browse(kind, genreId),
    queryFn: ({ pageParam }) => catalog.browse(kind, genreId, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });

export const useSearch = (query: string) =>
  useQuery({
    queryKey: catalogKeys.search(query),
    queryFn: () => catalog.search(query),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  });
