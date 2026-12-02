import { useEffect, useRef } from "react";
import { Icon } from "@/shared/ui/icon";

/** Loads the next page when the end of a listing comes within 600px (nearEnd in catalog_kit.dart). */
export function LoadMore({ hasMore, loading, failed, onMore }: { hasMore: boolean; loading: boolean; failed: boolean; onMore: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !hasMore || failed) return;
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && !loading && onMore(), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, loading, failed, onMore]);
  if (!hasMore && !failed) return <div className="h-5" />;
  return (
    <div ref={ref} className="flex justify-center py-5 text-caption text-white/55">
      {failed ? (
        <button type="button" onClick={onMore} className="flex items-center gap-1.5 transition-colors hover:text-white">
          <Icon name="refresh" size={16} />
          Ачаалж чадсангүй · Дахин оролдох
        </button>
      ) : (
        <span className="flex items-center gap-2.5">
          <span aria-hidden className="size-5 animate-spin-fast rounded-full border-[3px] border-white/12 border-t-white" />
          Ачааллаж байна...
        </span>
      )}
    </div>
  );
}
