import { Link } from "@tanstack/react-router";
import { wideArt } from "@/features/catalog";
import { cn } from "@/shared/lib/cn";
import { isToday, relativeDate } from "@/shared/lib/format";
import { NavBar } from "@/shared/ui/controls";
import { EmptyState, ErrorView } from "@/shared/ui/EmptyState";
import { Icon } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { Skeleton } from "@/shared/ui/skeleton";
import { useInbox } from "../application/queries";
import type { AppNotification } from "../domain/notification";

/** "N Notifications": rows of a thumbnail with title, body and relative date; today's rows are lifted and dotted. */
export function NotificationsPage() {
  const q = useInbox();
  return (
    <main className="mx-auto max-w-[820px] pb-24">
      <NavBar title="Мэдэгдэл" large />
      {q.isError ? (
        <ErrorView className="pt-16" error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data ? (
        <ul aria-hidden className="space-y-1 pt-2">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex gap-3.5 px-4 py-3.5 md:px-0">
              <Skeleton className="h-16 w-28 rounded" />
              <div className="flex-1 space-y-2 pt-1">
                <Skeleton className="h-3.5 w-3/5 rounded" />
                <Skeleton className="h-3 w-4/5 rounded" />
                <Skeleton className="h-2.5 w-20 rounded" />
              </div>
            </li>
          ))}
        </ul>
      ) : q.data.length === 0 ? (
        <EmptyState className="pt-24" icon="bell" title="Мэдэгдэл алга" message="Шинэ анги, багцын мэдээлэл энд гарч ирнэ." />
      ) : (
        <ul className="pt-2">
          {q.data.map((n, i) => (
            <li key={n.id} className="animate-rise" style={{ animationDelay: `${Math.min(i, 6) * 50}ms` }}>
              <Row item={n} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function Row({ item }: { item: AppNotification }) {
  const today = isToday(item.createdAt);
  const linked = item.linkedTitle;
  const body = (
    <>
      <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded">
        {linked && wideArt(linked) ? (
          <Img src={wideArt(linked)} className="absolute inset-0" />
        ) : (
          <span className="grid size-full place-items-center bg-surface">
            <Icon name="bell" size={24} />
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-[3px]">
        <p className="line-clamp-2 text-[14px] font-semibold leading-5">{item.title}</p>
        {item.body ? <p className="line-clamp-2 text-[13px] leading-5 text-fg-2">{item.body}</p> : null}
        <p className="text-caption text-fg-3">{relativeDate(item.createdAt)}</p>
      </div>
      {today ? <span className="size-2 shrink-0 rounded-full bg-white" /> : null}
    </>
  );
  const cls = cn("flex items-center gap-3.5 px-4 py-3.5 md:rounded-xl md:px-3", today && "bg-[#121212]");
  return linked ? (
    <Link to="/title/$id" params={{ id: linked.id }} className={cn(cls, "transition-colors duration-150 hover:bg-white/6")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
