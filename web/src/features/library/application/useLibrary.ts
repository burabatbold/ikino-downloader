import { useSyncExternalStore } from "react";
import { library } from "../module";
import type { Library } from "../domain/library";

export function useLibrary(): Library {
  return useSyncExternalStore(library.subscribe, library.getSnapshot);
}
