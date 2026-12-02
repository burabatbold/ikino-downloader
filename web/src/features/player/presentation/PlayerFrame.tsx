import { Slider } from "radix-ui";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { requestSignIn } from "@/features/auth";
import { episodeTitle, type Episode, type Show } from "@/features/catalog";
import { errorMessage, isOffline } from "@/shared/lib/errors";
import { cn } from "@/shared/lib/cn";
import { formatClockPadded } from "@/shared/lib/format";
import { GlowRingLoader } from "@/shared/ui/brand";
import { Button } from "@/shared/ui/button";
import { Icon, PlayGlyph, type IconName } from "@/shared/ui/icon";
import { Img } from "@/shared/ui/Img";
import type { Playback } from "../application/usePlayback";
import { episodeLabel, headline, inIntro, SPEEDS } from "../domain/playback";
import { ResumeSheet, SkipPill, UpNextCard } from "./overlays";

const HIDE_AFTER_MS = 3000;

/** A value that turns on only after staying true for 300ms, so brief HLS stalls never flash the loader. */
function useDebounced(value: boolean, ms = 300) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!value) {
      setOn(false);
      return;
    }
    const id = window.setTimeout(() => setOn(true), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return on;
}

type Menu = "speed" | "subtitles" | null;

export type FrameVariant = "framed" | "immersive" | "cinema";

/**
 * The player surface: the <video>, cue overlay, buffering ring, skip-intro and up-next, and custom controls that
 * hide after 3s idle. `framed` is the desktop 9:16 reel with a control bar; `immersive` is the full-screen phone
 * reel with tap, double-tap seek and the option row; `cinema` is the theatre player for films, filling the window
 * on any screen.
 */
export function PlayerFrame({
  playback: p,
  videoRef,
  show,
  episode,
  variant,
  poster,
  onStart,
  startLabel,
  startLocked,
  onBack,
  onEpisodes,
  onNext,
  aside,
}: {
  playback: Playback;
  videoRef: RefObject<HTMLVideoElement | null>;
  show: Show;
  episode: Episode;
  variant: FrameVariant;
  poster: string | null;
  /** The idle poster's play button. */
  onStart: () => void;
  startLabel: string;
  startLocked: boolean;
  onBack?: () => void;
  onEpisodes?: () => void;
  onNext: (e: Episode) => void;
  aside?: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [controls, setControls] = useState(true);
  const [menu, setMenu] = useState<Menu>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [flash, setFlash] = useState<1 | -1 | null>(null);
  const hideTimer = useRef(0);
  const lastTap = useRef<{ at: number; zone: number } | null>(null);
  const spinner = useDebounced(p.waiting && p.phase.kind !== "idle");
  const tracks = p.phase.kind === "ready" ? p.phase.access.subtitles : [];

  const wake = useCallback(() => {
    setControls(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setControls(false);
        setMenu(null);
      }
    }, HIDE_AFTER_MS);
  }, [videoRef]);

  useEffect(() => {
    if (!p.playing) setControls(true);
    else wake();
    return () => window.clearTimeout(hideTimer.current);
  }, [p.playing, wake]);

  useEffect(() => {
    const on = () => setFullscreen(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", on);
    return () => document.removeEventListener("fullscreenchange", on);
  }, []);

  /** In the theatre a phone also turns to landscape; iPhones, without element fullscreen, get the native player. */
  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const el = frame.current;
    if (el?.requestFullscreen) {
      void el
        .requestFullscreen()
        .then(() => {
          if (variant !== "cinema") return;
          const orientation = screen.orientation as ScreenOrientation & { lock?: (o: "landscape") => Promise<void> };
          return orientation.lock?.("landscape");
        })
        .catch(() => undefined);
    } else (videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null)?.webkitEnterFullscreen?.();
  }, [variant, videoRef]);

  const seekFlash = (dir: 1 | -1) => {
    setFlash(dir);
    window.setTimeout(() => setFlash(null), 600);
  };

  // Keyboard: space/K play, ←/→ ±10s, ↑/↓ volume, F fullscreen, M mute, N next episode. Never animated.
  useEffect(() => {
    if (p.phase.kind !== "ready") return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.closest("input, textarea, [role=dialog], [role=slider]") || t.isContentEditable)) return;
      const key = e.key.toLowerCase();
      const handled = (() => {
        switch (key) {
          case " ":
          case "k":
            if (t?.tagName === "BUTTON" && key === " ") return false;
            p.togglePlay();
            return true;
          case "arrowleft":
            p.seekBy(-10);
            return true;
          case "arrowright":
            p.seekBy(10);
            return true;
          case "arrowup":
            p.setVolume(p.volume + 0.1);
            return true;
          case "arrowdown":
            p.setVolume(p.volume - 0.1);
            return true;
          case "f":
            toggleFullscreen();
            return true;
          case "m":
            p.setMuted(!p.muted);
            return true;
          case "n":
            if (p.next) onNext(p.next);
            return !!p.next;
          default:
            return false;
        }
      })();
      if (handled) {
        e.preventDefault();
        wake();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [p, toggleFullscreen, onNext, wake]);

  const onSurfaceTap = (e: React.PointerEvent<HTMLDivElement>) => {
    if (p.phase.kind !== "ready") return;
    if (variant !== "immersive" && e.pointerType === "mouse") {
      p.togglePlay();
      wake();
      return;
    }
    // A tap toggles the controls at once; a second tap on the same side within 280ms seeks ±10s.
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const zone = x < rect.width / 3 ? -1 : x > (rect.width * 2) / 3 ? 1 : 0;
    const now = Date.now();
    const last = lastTap.current;
    lastTap.current = { at: now, zone };
    if (zone !== 0 && last && last.zone === zone && now - last.at < 280) {
      seekFlash(zone as 1 | -1);
      p.seekBy(zone * 10);
      return;
    }
    if (controls) {
      window.clearTimeout(hideTimer.current);
      setControls(false);
      setMenu(null);
    } else wake();
  };

  const showChrome = controls || p.phase.kind !== "ready" || !p.playing;
  const intro = p.phase.kind === "ready" && inIntro(episode, p.time.position);
  const upNext = p.upNext !== null && p.next ? p.next : null;

  return (
    <div
      ref={frame}
      data-pp={variant === "framed" ? "watch-player" : undefined}
      onPointerMove={(e) => e.pointerType === "mouse" && wake()}
      className={cn(
        "group/player relative isolate overflow-hidden bg-black text-white select-none",
        variant === "framed" ? "h-full" : "size-full",
        !showChrome && "cursor-none",
      )}
      style={variant === "framed" && !fullscreen ? { aspectRatio: "9 / 16" } : undefined}
    >
      <video
        ref={videoRef}
        playsInline
        crossOrigin="anonymous"
        preload="auto"
        data-testid="player-video"
        className="absolute inset-0 size-full object-contain"
      >
        {tracks.map((t) => (
          <track key={t.lang} kind="subtitles" srcLang={t.lang} label={t.label || t.lang} src={t.url} />
        ))}
      </video>

      <div className="absolute inset-0" onPointerUp={onSurfaceTap} onDoubleClick={() => variant !== "immersive" && toggleFullscreen()} />

      {p.subtitle && p.caption ? (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-6 flex justify-center transition-[bottom] duration-200 ease-[var(--ease-out)]",
            variant === "cinema" ? (showChrome ? "bottom-36 md:bottom-40" : "bottom-10 md:bottom-16") : showChrome ? "bottom-28" : "bottom-8",
          )}
        >
          <p className={cn("whitespace-pre-line rounded bg-black/60 px-2 py-0.5 text-center font-semibold leading-[1.35]", variant === "cinema" ? "text-[18px] md:text-[clamp(20px,1.9vw,34px)]" : "text-[18px]")}>{p.caption}</p>
        </div>
      ) : null}

      {flash ? (
        <div className={cn("pointer-events-none absolute inset-y-0 grid w-1/3 animate-fade place-items-center bg-white/25", flash > 0 ? "right-0 rounded-l-[120px]" : "left-0 rounded-r-[120px]")}>
          <span className="flex flex-col items-center text-[12px] font-semibold">
            <Icon name={flash > 0 ? "forward" : "rewind"} size={28} />
            {flash > 0 ? "+10s" : "-10s"}
          </span>
        </div>
      ) : null}

      <div className={cn("pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-200", spinner ? "opacity-100" : "opacity-0")}>
        {spinner ? <GlowRingLoader size={variant === "framed" ? 72 : 88} /> : null}
      </div>

      {p.phase.kind === "idle" ? (
        <IdlePoster poster={poster} label={startLabel} locked={startLocked} onStart={onStart} />
      ) : p.phase.kind === "signIn" ? (
        <SignInGate show={show} poster={poster} />
      ) : p.phase.kind === "failed" ? (
        <FailedView error={p.phase.error} onRetry={p.retry} />
      ) : (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 transition-[opacity,visibility]",
            variant === "framed" ? "duration-500 ease-[ease]" : "duration-200 ease-out",
            showChrome ? "visible opacity-100" : "invisible opacity-0 [&_*]:!pointer-events-none",
          )}
        >
          {variant === "cinema" ? (
            <CinemaChrome p={p} show={show} episode={episode} onBack={onBack} onEpisodes={onEpisodes} onNext={onNext} openMenu={(m) => setMenu((cur) => (cur === m ? null : m))} hasTracks={tracks.length > 0} fullscreen={fullscreen} toggleFullscreen={toggleFullscreen} />
          ) : null}
          {variant === "immersive" ? (
            <>
              <div className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(0,0,0,0.55),rgba(0,0,0,0))]" />
              <div className="absolute inset-x-0 bottom-0 h-44 bg-[linear-gradient(0deg,rgba(0,0,0,0.75),rgba(0,0,0,0))]" />
            </>
          ) : null}
          {variant === "framed" && !p.playing && p.phase.kind === "ready" && !spinner ? (
            <button
              type="button"
              aria-label="Play"
              onClick={() => p.togglePlay()}
              className="pointer-events-auto absolute left-1/2 top-1/2 grid size-[72px] -translate-x-1/2 -translate-y-1/2 animate-[pop_300ms_var(--ease-out)_both] place-items-center rounded-full bg-black/35 backdrop-blur-sm"
            >
              <PlayGlyph size={36} />
            </button>
          ) : null}
          {variant === "immersive" ? (
            <ImmersiveChrome p={p} show={show} episode={episode} onBack={onBack} onEpisodes={onEpisodes} onNext={onNext} openMenu={setMenu} hasTracks={tracks.length > 0} />
          ) : variant === "framed" ? (
            <FramedBar p={p} onNext={onNext} fullscreen={fullscreen} toggleFullscreen={toggleFullscreen} openMenu={(m) => setMenu((cur) => (cur === m ? null : m))} hasTracks={tracks.length > 0} />
          ) : null}
        </div>
      )}

      {(p.phase.kind === "signIn" || p.phase.kind === "failed") && variant !== "framed" && onBack ? (
        <div className="absolute left-3 top-[calc(env(safe-area-inset-top)+10px)] z-10 md:left-7 md:top-6">
          <CinemaButton icon="back" label="Back" onClick={onBack} className="bg-white/10 backdrop-blur-md hover:scale-100 hover:bg-white/20" />
        </div>
      ) : null}

      {menu ? <OptionMenu menu={menu} p={p} variant={variant} onClose={() => setMenu(null)} /> : null}

      {intro && !upNext ? (
        <div className={cn("absolute right-4 transition-[bottom] duration-200 ease-[var(--ease-out)] md:right-8", showChrome ? (variant === "cinema" ? "bottom-40" : "bottom-32") : "bottom-8")}>
          <SkipPill onClick={p.skipIntro} />
        </div>
      ) : null}
      {upNext && p.upNext !== null ? (
        <div className={cn("absolute right-3 transition-[bottom] duration-200 ease-[var(--ease-out)]", showChrome ? (variant === "cinema" ? "bottom-40" : "bottom-32") : "bottom-6")}>
          <UpNextCard
            title={episodeTitle(upNext)}
            secondsLeft={p.upNext}
            thumb={upNext.thumbUrl ?? show.backdropUrl ?? show.posterUrl}
            onPlay={() => onNext(upNext)}
            onCancel={p.cancelUpNext}
          />
        </div>
      ) : null}
      {aside}

      <ResumeSheet
        prompt={p.resume ? { ...p.resume, label: episodeLabel(show, episode), thumb: episode.thumbUrl ?? poster } : null}
        onChoice={p.answerResume}
      />
    </div>
  );
}

function IdlePoster({ poster, label, locked, onStart }: { poster: string | null; label: string; locked: boolean; onStart: () => void }) {
  return (
    <div className="absolute inset-0">
      <Img src={poster} eager className="absolute inset-0" />
      <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(0,0,0,0.85)_0%,rgba(0,0,0,0.1)_55%)]" />
      <div className="absolute inset-x-0 bottom-10 flex justify-center">
        <Button className="h-[54px] min-w-[200px] px-8 text-[17px]" onClick={onStart} autoFocus>
          {locked ? <Icon name="lock" size={22} /> : <PlayGlyph size={24} />}
          {label}
        </Button>
      </div>
    </div>
  );
}

/**
 * In place of the picture when a visitor presses play: the poster under a blur, what they get, and sign-in. The
 * dialog opens straight away; closing it leaves this so they can come back to it.
 */
function SignInGate({ show, poster }: { show: Show; poster: string | null }) {
  const art = show.posterUrl ?? poster;
  const ask = () => requestSignIn({ title: show.name, poster: art });
  useEffect(() => requestSignIn({ title: show.name, poster: art }), [show.name, art]);
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <Img src={poster} eager className="absolute inset-0 scale-110 opacity-60 blur-2xl" />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.35)_0%,rgba(0,0,0,0.85)_100%)]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 px-8 text-center">
        <span className="grid size-16 animate-pop place-items-center rounded-full border border-white/20 bg-white/10 backdrop-blur-md">
          <Icon name="lock" size={28} />
        </span>
        <div className="animate-rise space-y-2 [animation-delay:80ms]">
          <p className="text-[20px] font-bold leading-[1.3]">Sign in to watch</p>
          <p className="mx-auto max-w-[280px] text-[14px] leading-[1.5] text-white/70">Утасны дугаараараа нэг минутад нэвтэрч, үзэж эхлээрэй.</p>
        </div>
        <Button className="h-[52px] min-w-[200px] animate-rise px-8 [animation-delay:140ms]" onClick={ask}>
          Нэвтрэх
        </Button>
      </div>
    </div>
  );
}

function FailedView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const offline = isOffline(error);
  return (
    <div className="absolute inset-0 grid place-items-center bg-black px-10 text-center">
      <div className="flex flex-col items-center gap-2.5">
        <Icon name={offline ? "offline" : "alert"} size={32} className="text-fg-2" />
        <p className="text-heading-s">{offline ? "Холболт алга" : "Тоглуулж чадсангүй"}</p>
        <p className="text-body-m text-fg-2">{error instanceof Error && "reason" in error ? errorMessage(error) : "Видео ачаалж чадсангүй. Дахин оролдоно уу."}</p>
        <Button variant="secondary" size="md" className="mt-2 w-[200px]" onClick={onRetry}>
          <Icon name="refresh" size={20} />
          Дахин оролдох
        </Button>
      </div>
    </div>
  );
}

function Scrubber({ p, thick }: { p: Playback; thick?: boolean }) {
  const [drag, setDrag] = useState<number | null>(null);
  const duration = p.time.duration || 0;
  const value = drag ?? p.time.position;
  const buffered = duration ? (p.time.buffered / duration) * 100 : 0;
  return (
    <Slider.Root
      value={[value]}
      max={duration || 1}
      step={1}
      onValueChange={([v]) => setDrag(v ?? 0)}
      onValueCommit={([v]) => {
        setDrag(null);
        p.seekTo(v ?? 0);
      }}
      aria-label="Position"
      className={cn("group/scrub relative flex w-full cursor-pointer touch-none items-center", thick ? "h-5" : "h-3")}
    >
      <Slider.Track className={cn("relative w-full grow overflow-hidden rounded-[3px] bg-white/20 transition-[height] duration-150", thick ? "h-1 group-hover/scrub:h-1.5" : "h-[2px] group-hover/scrub:h-1")}>
        <span className="absolute inset-y-0 left-0 rounded-[3px] bg-white/50" style={{ width: `${buffered}%` }} />
        <Slider.Range data-pp="progress-played" className="absolute h-full rounded-[3px] bg-white" />
      </Slider.Track>
      <Slider.Thumb
        aria-valuetext={formatClockPadded(value)}
        className={cn("block rounded-full bg-white shadow transition-[scale] duration-150 focus-visible:outline-2 focus-visible:outline-white",
          thick ? "size-4" : "size-3.5",
          drag !== null
            ? "scale-[1.4]"
            : // Touch has no hover to reveal it, so the theatre keeps its thumb showing on phones.
              cn(thick && "max-md:scale-100", "scale-0 group-hover/scrub:scale-100 group-focus-within/scrub:scale-100"),
        )}
      />
    </Slider.Root>
  );
}

function BarButton({ icon, label, onClick, active, size = 20 }: { icon: IconName; label: string; onClick: () => void; active?: boolean; size?: number }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("grid size-8 place-items-center rounded-full transition-colors duration-150 hover:text-white", active ? "text-white" : "text-white/80")}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

/** Mute, with a level slider that slides open on hover or focus. */
function Volume({ p, big }: { p: Playback; big?: boolean }) {
  const label = p.muted ? "Unmute" : "Mute";
  const icon = p.muted || p.volume === 0 ? "muted" : "volume";
  return (
    <div className="group/vol flex items-center">
      {big ? <CinemaButton icon={icon} label={label} onClick={() => p.setMuted(!p.muted)} /> : <BarButton icon={icon} label={label} onClick={() => p.setMuted(!p.muted)} />}
      <Slider.Root
        value={[p.muted ? 0 : p.volume]}
        max={1}
        step={0.05}
        onValueChange={([v]) => p.setVolume(v ?? 0)}
        aria-label="Volume"
        className={cn(
          "relative flex h-5 w-0 cursor-pointer touch-none items-center overflow-hidden opacity-0 transition-[width,opacity] duration-200 group-hover/vol:opacity-100 group-focus-within/vol:opacity-100",
          big ? "group-hover/vol:w-24 group-focus-within/vol:w-24" : "group-hover/vol:w-16 group-focus-within/vol:w-16",
        )}
      >
        <Slider.Track className="relative h-[3px] grow rounded-full bg-white/30">
          <Slider.Range className="absolute h-full rounded-full bg-white" />
        </Slider.Track>
        <Slider.Thumb className="block size-3 rounded-full bg-white" />
      </Slider.Root>
    </div>
  );
}

/** The reference's bottom bar: play/pause, next, "00:03 / 03:22", quality, volume, speed, subtitles, fullscreen. */
function FramedBar({ p, onNext, fullscreen, toggleFullscreen, openMenu, hasTracks }: { p: Playback; onNext: (e: Episode) => void; fullscreen: boolean; toggleFullscreen: () => void; openMenu: (m: Exclude<Menu, null>) => void; hasTracks: boolean }) {
  const next = p.next;
  return (
    <div data-pp="controls" className="pointer-events-auto absolute inset-x-0 bottom-0 h-[52px] bg-black/80 px-[18px]">
      <div className="absolute inset-x-0 -top-[5px]">
        <Scrubber p={p} />
      </div>
      <div className="flex h-full items-center gap-3">
        <BarButton icon={p.playing ? "pause" : "play"} label={p.playing ? "Pause" : "Play"} onClick={p.togglePlay} />
        {next ? <BarButton icon="next" label="Next episode" onClick={() => onNext(next)} /> : null}
        <span className="ml-2 text-[14px] leading-10 tabular-nums text-white">
          {formatClockPadded(p.time.position)} / {formatClockPadded(p.time.duration)}
        </span>
        <span className="ml-auto" />
        {p.quality ? <span className="text-[13px] leading-6 text-white/80">{p.quality}</span> : null}
        <Volume p={p} />
        <BarButton icon="speed" label={`Speed (${p.speed === 1 ? "1" : p.speed}x)`} onClick={() => openMenu("speed")} />
        {hasTracks ? <BarButton icon={p.subtitle ? "subtitles" : "subtitlesOff"} label="Subtitles" onClick={() => openMenu("subtitles")} /> : null}
        <BarButton icon={fullscreen ? "exitFullscreen" : "fullscreen"} label={fullscreen ? "Exit fullscreen" : "Fullscreen"} onClick={toggleFullscreen} />
      </div>
    </div>
  );
}

/** Phone chrome: back and headline on top, the scrubber and an option row at the bottom. */
function ImmersiveChrome({ p, show, episode, onBack, onEpisodes, onNext, openMenu, hasTracks }: { p: Playback; show: Show; episode: Episode; onBack?: () => void; onEpisodes?: () => void; onNext: (e: Episode) => void; openMenu: (m: Exclude<Menu, null>) => void; hasTracks: boolean }) {
  const next = p.next;
  return (
    <>
      <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-3 px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
        <button type="button" aria-label="Back" onClick={onBack} className="grid size-11 place-items-center rounded-full bg-white/10 backdrop-blur-md">
          <Icon name="back" size={24} />
        </button>
        <p className="min-w-0 flex-1 truncate text-[14px] font-semibold">{headline(show, episode)}</p>
      </div>
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-14">
        <button type="button" aria-label="Rewind 10s" onClick={() => p.seekBy(-10)} className="pointer-events-auto grid size-14 place-items-center rounded-full active:scale-95">
          <Icon name="rewind" size={36} />
        </button>
        <button
          type="button"
          aria-label={p.playing ? "Pause" : "Play"}
          onClick={p.togglePlay}
          className={cn("pointer-events-auto grid size-[72px] place-items-center rounded-full bg-black/35 backdrop-blur-sm transition-opacity active:scale-95", p.waiting && "opacity-0")}
        >
          {p.playing ? <Icon name="pause" size={36} /> : <PlayGlyph size={36} />}
        </button>
        <button type="button" aria-label="Forward 10s" onClick={() => p.seekBy(10)} className="pointer-events-auto grid size-14 place-items-center rounded-full active:scale-95">
          <Icon name="forward" size={36} />
        </button>
      </div>
      <div className="pointer-events-auto absolute inset-x-0 bottom-0 px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]">
        <div className="flex items-center gap-2.5">
          <span className="text-[12px] font-semibold tabular-nums">{formatClockPadded(p.time.position)}</span>
          <Scrubber p={p} />
          <span className="text-[12px] font-semibold tabular-nums text-white/60">{formatClockPadded(p.time.duration)}</span>
        </div>
        <div className="mt-2 flex items-center gap-5 overflow-x-auto scrollbar-none">
          <Option icon="speed" label={`Speed (${p.speed === 1 ? "1" : p.speed}x)`} onClick={() => openMenu("speed")} />
          {onEpisodes ? <Option icon="episodes" label="Episodes" onClick={onEpisodes} /> : null}
          {hasTracks ? <Option icon={p.subtitle ? "subtitles" : "subtitlesOff"} label="Subtitles" onClick={() => openMenu("subtitles")} /> : null}
          {next ? <Option icon="next" label="Next episode" onClick={() => onNext(next)} /> : null}
        </div>
      </div>
    </>
  );
}

function CinemaButton({ icon, label, onClick, className }: { icon: IconName; label: string; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("grid size-11 shrink-0 place-items-center rounded-full text-white transition-transform duration-150 ease-[var(--ease-out)] hover:scale-110 active:scale-95 md:size-12", className)}
    >
      <Icon name={icon} size={28} />
    </button>
  );
}

/**
 * The theatre chrome for films. Desktop: back at the top, a thick scrubber with the time left, then play, ±10s and
 * volume, the title in the middle, and subtitles, speed and fullscreen. Phones keep the thumb-sized ±10s / play trio
 * in the middle and put the options in a row under the scrubber, with fullscreen turning the phone to landscape.
 */
function CinemaChrome({
  p,
  show,
  episode,
  onBack,
  onEpisodes,
  onNext,
  openMenu,
  hasTracks,
  fullscreen,
  toggleFullscreen,
}: {
  p: Playback;
  show: Show;
  episode: Episode;
  onBack?: () => void;
  onEpisodes?: () => void;
  onNext: (e: Episode) => void;
  openMenu: (m: Exclude<Menu, null>) => void;
  hasTracks: boolean;
  fullscreen: boolean;
  toggleFullscreen: () => void;
}) {
  const next = p.next;
  const left = Math.max(0, p.time.duration - p.time.position);
  const full = { icon: fullscreen ? ("exitFullscreen" as const) : ("fullscreen" as const), label: fullscreen ? "Exit fullscreen" : "Fullscreen" };
  return (
    <>
      <div className="absolute inset-x-0 top-0 h-36 bg-[linear-gradient(180deg,rgba(0,0,0,0.7),rgba(0,0,0,0))]" />
      <div className="absolute inset-x-0 bottom-0 h-60 bg-[linear-gradient(0deg,rgba(0,0,0,0.85),rgba(0,0,0,0))]" />
      <div className="pointer-events-auto absolute inset-x-0 top-0 flex items-center gap-2 px-3 pt-[calc(env(safe-area-inset-top)+10px)] md:px-7 md:pt-6">
        <CinemaButton icon="back" label="Back" onClick={() => onBack?.()} />
        <p className="min-w-0 flex-1 truncate text-[15px] font-semibold md:hidden">{headline(show, episode)}</p>
      </div>

      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-14 md:hidden">
        <button type="button" aria-label="Rewind 10s" onClick={() => p.seekBy(-10)} className="pointer-events-auto grid size-14 place-items-center rounded-full active:scale-95">
          <Icon name="rewind" size={36} />
        </button>
        <button
          type="button"
          aria-label={p.playing ? "Pause" : "Play"}
          onClick={p.togglePlay}
          className={cn("pointer-events-auto grid size-[72px] place-items-center rounded-full bg-black/35 backdrop-blur-sm transition-opacity active:scale-95", p.waiting && "opacity-0")}
        >
          {p.playing ? <Icon name="pause" size={36} /> : <PlayGlyph size={36} />}
        </button>
        <button type="button" aria-label="Forward 10s" onClick={() => p.seekBy(10)} className="pointer-events-auto grid size-14 place-items-center rounded-full active:scale-95">
          <Icon name="forward" size={36} />
        </button>
      </div>
      {!p.playing && !p.waiting ? (
        <button
          type="button"
          aria-label="Play"
          onClick={p.togglePlay}
          className="pointer-events-auto absolute left-1/2 top-1/2 hidden size-24 -translate-x-1/2 -translate-y-1/2 animate-[pop_300ms_var(--ease-out)_both] place-items-center rounded-full bg-black/40 backdrop-blur-sm md:grid"
        >
          <PlayGlyph size={44} />
        </button>
      ) : null}

      <div data-pp="cinema-controls" className="pointer-events-auto absolute inset-x-0 bottom-0 px-4 pb-[calc(env(safe-area-inset-bottom)+10px)] md:px-8 md:pb-6">
        <div className="flex items-center gap-3 md:gap-4">
          <span className="text-[12px] font-semibold tabular-nums md:hidden">{formatClockPadded(p.time.position)}</span>
          <Scrubber p={p} thick />
          <span className="text-[12px] font-semibold tabular-nums text-white/80 md:text-[15px] md:text-white">-{formatClockPadded(left)}</span>
        </div>
        <div className="mt-1 hidden items-center gap-2 md:flex">
          <CinemaButton icon={p.playing ? "pause" : "play"} label={p.playing ? "Pause" : "Play"} onClick={p.togglePlay} />
          <CinemaButton icon="rewind" label="Rewind 10s" onClick={() => p.seekBy(-10)} />
          <CinemaButton icon="forward" label="Forward 10s" onClick={() => p.seekBy(10)} />
          <Volume p={p} big />
          <p className="min-w-0 flex-1 truncate px-4 text-center text-[17px] font-semibold">{headline(show, episode)}</p>
          {next ? <CinemaButton icon="next" label="Next episode" onClick={() => onNext(next)} /> : null}
          {onEpisodes ? <CinemaButton icon="episodes" label="Episodes" onClick={onEpisodes} /> : null}
          {hasTracks ? <CinemaButton icon={p.subtitle ? "subtitles" : "subtitlesOff"} label="Subtitles" onClick={() => openMenu("subtitles")} /> : null}
          <CinemaButton icon="speed" label={`Speed (${p.speed === 1 ? "1" : p.speed}x)`} onClick={() => openMenu("speed")} />
          <CinemaButton icon={full.icon} label={full.label} onClick={toggleFullscreen} />
        </div>
        <div className="mt-1.5 flex items-center gap-5 overflow-x-auto scrollbar-none md:hidden">
          <Option icon="speed" label={`Speed (${p.speed === 1 ? "1" : p.speed}x)`} onClick={() => openMenu("speed")} />
          {hasTracks ? <Option icon={p.subtitle ? "subtitles" : "subtitlesOff"} label="Subtitles" onClick={() => openMenu("subtitles")} /> : null}
          {next ? <Option icon="next" label="Next episode" onClick={() => onNext(next)} /> : null}
          {onEpisodes ? <Option icon="episodes" label="Episodes" onClick={onEpisodes} /> : null}
          <span className="ml-auto" />
          <Option icon={full.icon} label={fullscreen ? "Minimize" : "Maximize"} onClick={toggleFullscreen} />
        </div>
      </div>
    </>
  );
}

function Option({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex shrink-0 items-center gap-2 py-1.5 text-[14px] font-semibold">
      <Icon name={icon} size={20} />
      {label}
    </button>
  );
}

/** Speed and subtitle choices, drawn inside the frame so they also work in fullscreen. */
function OptionMenu({ menu, p, variant, onClose }: { menu: Exclude<Menu, null>; p: Playback; variant: FrameVariant; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && onClose();
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown, true);
    ref.current?.querySelector<HTMLButtonElement>("[aria-checked=true]")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown, true);
    };
  }, [onClose]);
  const tracks = p.phase.kind === "ready" ? p.phase.access.subtitles : [];
  const rows =
    menu === "speed"
      ? SPEEDS.map((s) => ({ key: String(s), label: s === 1 ? "Normal (1.0x)" : `${s}x`, icon: "speed" as const, current: s === p.speed, pick: () => p.setSpeed(s) }))
      : [
          { key: "off", label: "Off", icon: "subtitlesOff" as const, current: !p.subtitle, pick: () => p.chooseSubtitle(null) },
          ...tracks.map((t) => ({ key: t.lang, label: t.label || t.lang, icon: "subtitles" as const, current: p.subtitle?.lang === t.lang, pick: () => p.chooseSubtitle(t) })),
        ];
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={menu === "speed" ? "Playback speed" : "Subtitles"}
      className={cn(
        "absolute z-20 w-60 origin-bottom-right animate-[tip-in_160ms_var(--ease-out)_both] rounded-2xl bg-sheet/95 p-1.5 shadow-2xl backdrop-blur-md",
        variant === "framed" ? "bottom-16 right-3" : variant === "cinema" ? "inset-x-3 bottom-28 w-auto md:inset-x-auto md:bottom-32 md:right-8 md:w-64" : "inset-x-3 bottom-24 w-auto",
      )}
    >
      <p className="px-3 pb-1 pt-2 text-heading-s">{menu === "speed" ? "Playback speed" : "Subtitles"}</p>
      {rows.map((r) => (
        <button
          key={r.key}
          type="button"
          role="menuitemradio"
          aria-checked={r.current}
          onClick={() => {
            r.pick();
            onClose();
          }}
          className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition-colors hover:bg-white/8", r.current ? "text-white" : "text-fg-2")}
        >
          <Icon name={r.icon} size={20} />
          <span className="flex-1">{r.label}</span>
          {r.current ? <Icon name="check" size={16} /> : null}
        </button>
      ))}
    </div>
  );
}
