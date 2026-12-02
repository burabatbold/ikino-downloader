const two = (v: number) => String(v).padStart(2, "0");

/** "1ц 24м" / "42м" / "45с" from seconds. */
export function formatRuntime(seconds: number): string {
  if (seconds < 60) return `${seconds}с`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}ц ${m}м` : `${m}м`;
}

/** "9,900₮". */
export function formatMnt(amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}₮`;
}

/** "1:02:03" / "4:05". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** "00:03" / "1:02:03": the reference player's time readout. */
export function formatClockPadded(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const body = `${two(Math.floor((s % 3600) / 60))}:${two(s % 60)}`;
  return h > 0 ? `${h}:${body}` : body;
}

/** "2026.10.10" */
export function formatDay(d: Date): string {
  return `${d.getFullYear()}.${two(d.getMonth() + 1)}.${two(d.getDate())}`;
}

/** "2026.10.10, 21:04" */
export function formatStamp(d: Date): string {
  return `${formatDay(d)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** "өнөөдөр 09:12", else a full stamp. */
export function formatLastActive(d: Date, now = new Date()): string {
  return sameDay(d, now) ? `өнөөдөр ${two(d.getHours())}:${two(d.getMinutes())}` : formatStamp(d);
}

export const isToday = (d: Date, now = new Date()) => sameDay(d, now);

/** "Өнөөдөр", "Өчигдөр", "N хоногийн өмнө", else the day. */
export function relativeDate(d: Date, now = new Date()): string {
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(now) - day(d)) / 86_400_000);
  if (diff <= 0) return "Өнөөдөр";
  if (diff === 1) return "Өчигдөр";
  if (diff < 30) return `${diff} хоногийн өмнө`;
  return formatDay(d);
}
