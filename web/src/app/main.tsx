import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ApiError } from "@/shared/lib/errors";
import { session } from "@/features/session";
import { router } from "./router";
import "./theme/styles.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Access refusals and missing rows are answers, not blips.
      retry: (count, error) => !(error instanceof ApiError && error.reason.kind !== "offline") && count < 2,
    },
  },
});

// A route change that lands while another is still fading skips the older transition. That is expected; keep its
// rejected promises from surfacing as page errors.
if (typeof document.startViewTransition === "function") {
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = ((arg: Parameters<typeof start>[0]) => {
    const t = start(arg);
    for (const p of [t.ready, t.finished, t.updateCallbackDone]) p.catch(() => undefined);
    return t;
  }) as typeof document.startViewTransition;
}

void session.restore();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
