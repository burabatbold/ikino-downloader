import { deviceLabel, platformLine, type DeviceCard } from "@/features/session";
import { formatLastActive, formatStamp } from "@/shared/lib/format";
import { CardGroup, NavBar, SectionLabel } from "@/shared/ui/controls";
import { ErrorView } from "@/shared/ui/EmptyState";
import { Icon } from "@/shared/ui/icon";
import { Skeleton } from "@/shared/ui/skeleton";
import { useMyDevices } from "../application/queries";

const statusLabel = { replaced: "Replaced", signed_out: "Signed out", active: "Active" } as const;

/** "P Төхөөрөмжүүд": the active device, the one-device note and the sign-in history. */
export function DevicesPage() {
  const q = useMyDevices();
  return (
    <main className="mx-auto max-w-[720px] pb-24">
      <NavBar title="Devices & security" />
      <div className="px-4 pt-3.5 md:px-0">
        {q.isError ? (
          <ErrorView className="pt-16" error={q.error} onRetry={() => void q.refetch()} />
        ) : !q.data ? (
          <div aria-hidden className="space-y-3">
            <Skeleton className="h-3 w-32 rounded" />
            <Skeleton className="h-[86px] rounded-2xl" />
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="mt-6 h-3 w-32 rounded" />
            <Skeleton className="h-40 rounded-2xl" />
          </div>
        ) : (
          <div className="space-y-2">
            <SectionLabel>Active device</SectionLabel>
            {q.data.current ? <Current device={q.data.current} /> : <Empty text="No active device registered" />}
            <div className="flex items-start gap-2.5 rounded-xl bg-info/10 px-3.5 py-2.5 text-info">
              <Icon name="shieldCheck" size={20} />
              <p className="text-caption leading-[1.4] text-white/80">One account = one device. Signing in on a new device requires an SMS code and automatically signs out this device.</p>
            </div>
            <div className="pt-4">
              <SectionLabel>Sign-in history</SectionLabel>
            </div>
            {q.data.history.length === 0 ? (
              <Empty text="No sign-in history" />
            ) : (
              <CardGroup className="animate-rise [animation-delay:80ms]">
                {q.data.history.map((d) => (
                  <History key={d.id} device={d} />
                ))}
              </CardGroup>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function Current({ device }: { device: DeviceCard }) {
  const line = device.osVersion || platformLine(device);
  return (
    <div className="flex animate-rise items-center gap-3.5 rounded-2xl bg-card p-3.5">
      <span className="grid size-11 place-items-center rounded-full bg-online/14 text-online">
        <Icon name={device.platform === "web" ? "monitor" : "phone"} size={24} />
      </span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-[15px] font-semibold">{deviceLabel(device)}</p>
        {line ? <p className="truncate text-caption text-fg-3">{[line, device.appVersion ? `BI Box ${device.appVersion}` : ""].filter(Boolean).join(" · ")}</p> : null}
        <p className="text-caption text-white/55">Last active {formatLastActive(device.lastActiveAt)}</p>
      </div>
      <span className="flex items-center gap-1.5 rounded-lg bg-online/16 px-2 py-1 text-[10px] font-semibold text-online">
        <span className="size-1.5 rounded-full bg-current" />
        This device
      </span>
    </div>
  );
}

function History({ device }: { device: DeviceCard }) {
  const when = formatStamp(device.endedAt ?? device.lastActiveAt);
  const line = platformLine(device);
  return (
    <div className="flex items-center gap-3 px-3.5 py-2.5">
      <Icon name={device.platform === "web" ? "monitor" : "phone"} size={20} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium">{deviceLabel(device)}</p>
        <p className="truncate text-caption text-fg-3">{line ? `${when} · ${line}` : when}</p>
      </div>
      <span className="text-caption text-white/40">{statusLabel[device.status]}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl bg-card p-3.5 text-[13px] font-medium text-fg-3">{text}</p>;
}
