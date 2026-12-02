import { formatClock } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Dialog, BottomSheet } from "@/shared/ui/dialog";
import { Icon, PlayGlyph } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import { UP_NEXT_WINDOW } from "../domain/playback";

export type ResumePromptView = { position: number; total: number; label: string; thumb: string | null };

/** A pill over the picture for "Оршил алгасах". */
export function SkipPill({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex animate-[rise_220ms_var(--ease-out)_both] items-center gap-2 rounded-full border-[1.5px] border-white/70 bg-black/55 px-[18px] py-[11px] text-[14px] font-semibold backdrop-blur-sm transition-colors hover:bg-black/75"
    >
      <Icon name="next" size={16} />
      Skip intro
    </button>
  );
}

/** Batubox `UpNext`: the next-episode card with a countdown ring around play. */
export function UpNextCard({ title, secondsLeft, thumb, onPlay, onCancel }: { title: string; secondsLeft: number; thumb: string | null; onPlay: () => void; onCancel: () => void }) {
  const fraction = Math.min(1, Math.max(0, secondsLeft / UP_NEXT_WINDOW));
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex h-[88px] w-[min(340px,calc(100vw-32px))] animate-[rise_260ms_var(--ease-out)_both] items-center gap-3 rounded-xl bg-surface/95 pl-3 shadow-2xl backdrop-blur-md">
      <Img src={thumb} className="h-[58px] w-[104px] shrink-0 rounded-md" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-fg-2">NEXT EPISODE</p>
        <p className="truncate text-[14px] font-semibold">{title}</p>
        <p className="text-caption text-fg-2">in {secondsLeft}s</p>
      </div>
      <button type="button" aria-label="Play next episode" onClick={onPlay} className="relative grid size-10 shrink-0 place-items-center rounded-full transition-transform active:scale-95">
        <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="3" />
          <circle cx="20" cy="20" r={r} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - fraction)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
        </svg>
        <PlayGlyph size={16} />
      </button>
      <button type="button" aria-label="Cancel" onClick={onCancel} className="grid h-full w-9 shrink-0 place-items-center text-fg-2 hover:text-white">
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

/** Batubox `ResumeSheet`: continue from the saved position or restart. Dismissing it counts as continue. */
export function ResumeSheet({ prompt, onChoice }: { prompt: ResumePromptView | null; onChoice: (c: "resume" | "restart") => void }) {
  const remaining = prompt ? Math.max(0, prompt.total - prompt.position) : 0;
  const fraction = prompt && prompt.total > 0 ? prompt.position / prompt.total : 0;
  return (
    <Dialog open={!!prompt} onOpenChange={(open) => !open && onChoice("resume")}>
      {prompt ? (
        <BottomSheet title="Continue watching?" className="max-w-[480px] px-5 pb-[calc(env(safe-area-inset-bottom)+16px)] text-center [&>h2]:px-0 [&>h2]:text-[20px] [&>h2]:font-bold">
          <p className="mt-1 text-[13px] text-white/65">You left off partway through this episode.</p>
          <div className="mt-4 flex items-center gap-3 rounded-[14px] bg-white/6 p-2.5 pr-3 text-left">
            <div className="relative h-[54px] w-24 shrink-0 overflow-hidden rounded-lg">
              <Img src={prompt.thumb} className="absolute inset-0" />
              <span className="absolute inset-0 grid place-items-center">
                <PlayGlyph size={20} />
              </span>
              <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
                <div className="h-full bg-white" style={{ width: `${fraction * 100}%` }} />
              </div>
            </div>
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">{prompt.label}</p>
              <p className="text-caption text-fg-3">
                {formatClock(remaining)} remaining · {Math.floor(prompt.total / 60)} min
              </p>
            </div>
          </div>
          <div className="mt-4 flex gap-2.5">
            <Button variant="outline" className="flex-1" onClick={() => onChoice("restart")}>
              From start
            </Button>
            <Button className="flex-1" onClick={() => onChoice("resume")} autoFocus>
              <PlayGlyph size={20} />
              From {formatClock(prompt.position)}
            </Button>
          </div>
        </BottomSheet>
      ) : null}
    </Dialog>
  );
}
