import { deviceLabel, platformLine, type DeviceCard } from "@/features/session";
import { Icon, type IconName } from "@/shared/ui/icon";

/** The 96px tinted icon that springs in, with the centred title and body under it. */
export function StatusHeader({ icon, tone, title, body }: { icon: IconName; tone: "white" | "danger"; title: string; body: string }) {
  const color = tone === "danger" ? "text-danger bg-danger/14" : "text-white bg-white/14";
  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <div className={`grid size-24 animate-pop place-items-center rounded-full ${color}`}>
        <Icon name={icon} size={44} />
      </div>
      <div className="space-y-2.5">
        <h1 className="text-[24px] font-bold leading-[1.4]">{title}</h1>
        <p className="text-[14px] leading-[1.4] text-white/70">{body}</p>
      </div>
    </div>
  );
}

/** Batubox `DeviceCard`: icon circle, name, platform line, detail and a status badge. */
export function DeviceTile({ device, badge, tone, detail }: { device: DeviceCard; badge: string; tone: "online" | "white"; detail: string }) {
  const accent = tone === "online" ? "text-online" : "text-white";
  const tint = tone === "online" ? "bg-online/14" : "bg-white/14";
  const line = platformLine(device);
  return (
    <div className="flex items-center gap-3.5 rounded-2xl bg-surface p-3.5">
      <div className={`grid size-11 shrink-0 place-items-center rounded-full ${tint} ${accent}`}>
        <Icon name={device.platform === "web" ? "monitor" : "phone"} size={24} />
      </div>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-[15px] font-semibold leading-[1.4]">{deviceLabel(device)}</p>
        {line ? <p className="truncate text-caption text-fg-3">{line}</p> : null}
        <p className="line-clamp-2 text-caption text-white/55">{detail}</p>
      </div>
      <span className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold leading-[1.4] ${tint} ${accent}`}>
        <span className="size-1.5 rounded-full bg-current" />
        {badge}
      </span>
    </div>
  );
}

/** Batubox `Note`: a tinted, bordered box with a leading icon. */
export function NoteBox({ icon, tone, children }: { icon: IconName; tone: "white" | "danger" | "info"; children: string }) {
  const styles = { white: "bg-white/10 border-white/25 text-white", danger: "bg-danger/10 border-danger/25 text-danger", info: "bg-info/10 border-info/0 text-info" }[tone];
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 ${styles}`}>
      <Icon name={icon} size={20} />
      <p className="text-[13px] font-medium leading-[1.4] text-white/85">{children}</p>
    </div>
  );
}
