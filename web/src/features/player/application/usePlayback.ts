import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { catalog, type Episode, type Show, type SubtitleTrack } from "@/features/catalog";
import { isFinished, library } from "@/features/library";
import { session, useSession } from "@/features/session";
import { ApiError, deniesAccess } from "@/shared/lib/errors";
import { useLatest } from "@/shared/lib/hooks";
import { attachStream, playsNatively } from "@/shared/lib/stream";
import { nextOf, SEEK_STEP, upNextLeft, type Phase } from "../domain/playback";

const RECORD_EVERY_MS = 5000;


export type ResumePrompt = { position: number; total: number };

export type Playback = ReturnType<typeof usePlayback>;

/**
 * One episode's playback on one <video>: signs the stream through `play`, attaches HLS, offers to resume, records
 * progress to the library, counts down to the next episode and routes access refusals (player_screen.dart).
 */
export function usePlayback({
  videoRef,
  show,
  episodes,
  episode,
  started,
  onAdvance,
}: {
  videoRef: RefObject<HTMLVideoElement | null>;
  show: Show;
  episodes: readonly Episode[];
  episode: Episode;
  /** False on the title page until the viewer presses play. */
  started: boolean;
  onAdvance: (next: Episode) => void;
}) {
  const navigate = useNavigate();
  const signedIn = useSession().kind === "signedIn";
  const [phase, setPhase] = useState<Phase>({ kind: started ? "loading" : "idle" });
  const [time, setTime] = useState({ position: 0, duration: 0, buffered: 0 });
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolumeState] = useState(1);
  const [speed, setSpeedState] = useState(1);
  const [quality, setQuality] = useState<string | null>(null);
  const [subtitle, setSubtitle] = useState<SubtitleTrack | null>(null);
  const subtitleChosen = useRef(false);
  const [caption, setCaption] = useState("");
  const [resume, setResume] = useState<ResumePrompt | null>(null);
  const [upNextCancelled, setUpNextCancelled] = useState(false);
  const [retry, setRetry] = useState(0);
  const advanced = useRef(false);
  const lastRecorded = useRef(-1);

  const current = useLatest({ show, episode });

  const record = useCallback(() => {
    const v = videoRef.current;
    const { show: s, episode: e } = current.current;
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0 || v.currentTime < 3) return;
    if (Math.floor(v.currentTime) === lastRecorded.current) return;
    lastRecorded.current = Math.floor(v.currentTime);
    library.recordProgress({
      episodeId: e.id,
      episodeNumber: e.number,
      episodeName: e.name,
      thumbUrl: e.thumbUrl,
      title: s,
      positionSec: v.currentTime,
      durationSec: v.duration,
      updatedAt: new Date(),
    });
  }, [videoRef, current]);

  // Sign the stream whenever the episode changes (once playback has started).
  useEffect(() => {
    if (!started) {
      setPhase({ kind: "idle" });
      return;
    }
    // Signing in re-runs this, and the episode starts from here.
    if (!signedIn) {
      setPhase({ kind: "signIn" });
      return;
    }
    let cancelled = false;
    advanced.current = false;
    lastRecorded.current = -1;
    setUpNextCancelled(false);
    setResume(null);
    setCaption("");
    setTime({ position: 0, duration: 0, buffered: 0 });
    setPhase({ kind: "loading" });
    catalog.play(episode.id).then(
      (access) => {
        if (cancelled) return;
        const pick = subtitleChosen.current
          ? (access.subtitles.find((s) => s.lang === subtitleRef.current?.lang) ?? null)
          : (access.subtitles.find((s) => s.isDefault) ?? null);
        setSubtitle(pick);
        setPhase({ kind: "ready", access });
      },
      (error: unknown) => {
        if (cancelled) return;
        if (error instanceof ApiError && error.reason.kind === "subscriptionRequired") {
          void navigate({ to: "/paywall", replace: true });
        } else if (error instanceof ApiError && deniesAccess(error.reason)) {
          void session.accessDenied(error.reason);
          setPhase({ kind: "failed", error });
        } else {
          setPhase({ kind: "failed", error });
        }
      },
    );
    return () => {
      cancelled = true;
      record();
    };
  }, [episode.id, started, signedIn, retry, navigate, record]);

  const subtitleRef = useLatest(subtitle);

  // Attach the signed stream to the element.
  const streamUrl = phase.kind === "ready" ? phase.access.streamUrl : null;
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !streamUrl) return;
    setQuality(null);
    return attachStream(v, streamUrl, { onQuality: setQuality, onFatal: (error) => setPhase({ kind: "failed", error }) });
  }, [streamUrl, videoRef]);

  const play = useCallback(async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      await v.play();
    } catch (e) {
      // Without a gesture the browser only allows muted playback; start muted rather than not at all.
      if (e instanceof DOMException && e.name === "NotAllowedError") {
        v.muted = true;
        await v.play().catch(() => undefined);
      }
    }
  }, [videoRef]);

  // Element events → UI state; resume prompt once metadata lands.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !streamUrl) return;
    const sync = () => {
      const b = v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0;
      setTime({ position: v.currentTime, duration: Number.isFinite(v.duration) ? v.duration : 0, buffered: b });
    };
    const onMeta = () => {
      sync();
      v.playbackRate = speedRef.current;
      if (!quality && v.videoHeight) setQuality(`${Math.min(v.videoWidth || v.videoHeight, v.videoHeight)}P`);
      const saved = library.getSnapshot().progress.get(current.current.episode.id);
      if (saved && !isFinished(saved) && saved.positionSec > 5 && saved.positionSec < v.duration) {
        setResume({ position: saved.positionSec, total: v.duration });
      } else {
        void play();
      }
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => {
      setPlaying(false);
      record();
    };
    const onWaiting = () => setWaiting(true);
    const onPlaying = () => setWaiting(false);
    const onVolume = () => {
      setMuted(v.muted);
      setVolumeState(v.volume);
    };
    const onError = () => {
      if (playsNatively() && v.error) setPhase({ kind: "failed", error: v.error });
    };
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("timeupdate", sync);
    v.addEventListener("progress", sync);
    v.addEventListener("durationchange", sync);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("waiting", onWaiting);
    v.addEventListener("playing", onPlaying);
    v.addEventListener("canplay", onPlaying);
    v.addEventListener("volumechange", onVolume);
    v.addEventListener("error", onError);
    return () => {
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("timeupdate", sync);
      v.removeEventListener("progress", sync);
      v.removeEventListener("durationchange", sync);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("waiting", onWaiting);
      v.removeEventListener("playing", onPlaying);
      v.removeEventListener("canplay", onPlaying);
      v.removeEventListener("volumechange", onVolume);
      v.removeEventListener("error", onError);
      setPlaying(false);
    };
  }, [streamUrl, videoRef, play, record, current]);

  const speedRef = useLatest(speed);

  // Record every 5s while playing, and when the tab hides.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (videoRef.current && !videoRef.current.paused) record();
    }, RECORD_EVERY_MS);
    const hide = () => record();
    window.addEventListener("pagehide", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [record, videoRef]);

  // Subtitles: the chosen track is read as hidden cues and drawn by the player, raised over the controls.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !streamUrl) return;
    const tracks = Array.from(v.textTracks);
    let active: TextTrack | null = null;
    for (const t of tracks) {
      const on = !!subtitle && t.language === subtitle.lang;
      t.mode = on ? "hidden" : "disabled";
      if (on) active = t;
    }
    setCaption("");
    if (!active) return;
    const track = active;
    const onCue = () => {
      const cues = track.activeCues ? Array.from(track.activeCues) : [];
      setCaption(cues.map((c) => (c as VTTCue).text.replace(/<[^>]+>/g, "")).join("\n"));
    };
    track.addEventListener("cuechange", onCue);
    return () => track.removeEventListener("cuechange", onCue);
  }, [subtitle, streamUrl, videoRef]);

  const next = nextOf(episodes, episode);
  const upNext = next && !upNextCancelled && !resume ? upNextLeft(episode, time.position, time.duration) : null;
  const ended = time.duration > 0 && time.position >= time.duration - 0.25;

  const advance = useLatest(onAdvance);
  useEffect(() => {
    if (!next || advanced.current || resume) return;
    if (upNext === 0 || (ended && !upNextCancelled)) {
      advanced.current = true;
      record();
      advance.current(next);
    }
  }, [upNext, ended, next, upNextCancelled, resume, record, advance]);

  const v = () => videoRef.current;
  const pendingSeek = useRef<{ to: number; at: number } | null>(null);

  return {
    phase,
    episode,
    next,
    time,
    playing,
    waiting: phase.kind === "loading" || waiting,
    muted,
    volume,
    speed,
    quality,
    subtitle,
    caption,
    resume,
    upNext,
    ended,
    togglePlay() {
      const el = v();
      if (!el) return;
      if (el.paused) {
        if (el.ended) el.currentTime = 0;
        void play();
      } else el.pause();
    },
    /** Quick repeated ±10s presses stack on the last target, since the reported position lags a seek. */
    seekBy(seconds: number = SEEK_STEP) {
      const el = v();
      if (!el || !Number.isFinite(el.duration)) return;
      const now = Date.now();
      const base = pendingSeek.current && now - pendingSeek.current.at < 1200 ? pendingSeek.current.to : el.currentTime;
      const to = Math.min(el.duration, Math.max(0, base + seconds));
      pendingSeek.current = { to, at: now };
      el.currentTime = to;
    },
    seekTo(seconds: number) {
      const el = v();
      if (el) el.currentTime = seconds;
    },
    skipIntro() {
      const el = v();
      if (el && episode.introEndSec !== null) el.currentTime = episode.introEndSec;
    },
    setMuted(m: boolean) {
      const el = v();
      if (el) el.muted = m;
    },
    setVolume(value: number) {
      const el = v();
      if (!el) return;
      el.volume = Math.min(1, Math.max(0, value));
      el.muted = value <= 0;
    },
    setSpeed(s: number) {
      setSpeedState(s);
      const el = v();
      if (el) el.playbackRate = s;
    },
    chooseSubtitle(track: SubtitleTrack | null) {
      subtitleChosen.current = true;
      setSubtitle(track);
    },
    answerResume(choice: "resume" | "restart") {
      const el = v();
      const prompt = resume;
      setResume(null);
      if (!el || !prompt) return;
      el.currentTime = choice === "restart" ? 0 : prompt.position;
      void play();
    },
    cancelUpNext: () => setUpNextCancelled(true),
    retry: () => setRetry((r) => r + 1),
  };
}
