/** Safari plays HLS itself; everywhere else hls.js feeds Media Source Extensions. */
const isSafari = () => /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);

export type StreamEvents = {
  /** Lines of the playing rendition ("480P"), when hls.js knows it. */
  onQuality?: (label: string | null) => void;
  onFatal?: (error: Error) => void;
  maxBufferLength?: number;
};

/**
 * Attaches an HLS stream to a <video>. hls.js loads on demand (it is most of the player's weight), so pages that
 * never play don't download it. Returns a detach function that is safe to call before loading finishes.
 */
export function attachStream(video: HTMLVideoElement, url: string, events: StreamEvents = {}): () => void {
  let detached = false;
  let destroy: (() => void) | null = null;
  const native = () => {
    video.src = url;
  };
  if (isSafari() && video.canPlayType("application/vnd.apple.mpegurl")) native();
  else {
    void import("hls.js").then(({ default: Hls }) => {
      if (detached) return;
      if (!Hls.isSupported()) return native();
      const hls = new Hls({
        capLevelToPlayerSize: true,
        maxBufferLength: events.maxBufferLength ?? 30,
        xhrSetup(xhr, reqUrl) {
          const m = reqUrl.match(/^https?:\/\/([^/]+)(\/.*)/);
          if (m && !m[1]!.startsWith("localhost")) xhr.open("GET", `/cdn-proxy/${m[1]}${m[2]}`, true);
        },
        manifestLoadingTimeOut: 60000,
        manifestLoadingMaxRetry: 6,
        levelLoadingTimeOut: 60000,
        levelLoadingMaxRetry: 6,
        fragLoadingTimeOut: 60000,
      });
      hls.on(Hls.Events.LEVEL_SWITCHED, (_e, d) => {
        const level = hls.levels[d.level];
        const lines = level ? Math.min(level.width || level.height, level.height || level.width) : 0;
        events.onQuality?.(lines ? `${lines}P` : null);
      });
      hls.on(Hls.Events.ERROR, (_e, d) => {
        if (!d.fatal) return;
        if (d.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
        else events.onFatal?.(new Error(d.details));
      });
      hls.loadSource(url);
      hls.attachMedia(video);
      destroy = () => hls.destroy();
    }, () => events.onFatal?.(new Error("hls.js failed to load")));
  }
  return () => {
    detached = true;
    destroy?.();
    video.removeAttribute("src");
    video.load();
  };
}

export const playsNatively = () => isSafari();
