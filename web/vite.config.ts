import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import http2 from "node:http2";
import { defineConfig, loadEnv } from "vite";
import pkg from "./package.json" with { type: "json" };

const CDN_HOSTS = ["boldfield.top", "quickvalley.top", "novasand.top", "plainspark.top", "boldivory.top"];

const h2sessions = new Map<string, ReturnType<typeof http2.connect>>();

function getH2Session(host: string) {
  let session = h2sessions.get(host);
  if (session && !session.closed && !session.destroyed) return session;
  session = http2.connect(`https://${host}`);
  session.on("error", () => { session!.close(); h2sessions.delete(host); });
  session.on("close", () => h2sessions.delete(host));
  h2sessions.set(host, session);
  return session;
}

function proxyH2(host: string, path: string, res: import("http").ServerResponse) {
  const session = getH2Session(host);
  const req = session.request({
    ":path": path,
    ":method": "GET",
    "origin": "https://www.movy.sx",
    "referer": "https://www.movy.sx/",
  });
  req.on("response", (headers) => {
    const status = (headers[":status"] as number) ?? 502;
    const outHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers)) {
      if (!k.startsWith(":") && v !== undefined) outHeaders[k] = String(v);
    }
    outHeaders["access-control-allow-origin"] = "*";
    res.writeHead(status, outHeaders);
    req.pipe(res);
  });
  req.on("error", () => { if (!res.headersSent) { res.writeHead(502); } res.end(); });
  req.end();
}

function fetchH2Buffer(host: string, path: string): Promise<{ status: number; data: Buffer }> {
  return new Promise((resolve, reject) => {
    const session = getH2Session(host);
    const req = session.request({
      ":path": path,
      ":method": "GET",
      "origin": "https://www.movy.sx",
      "referer": "https://www.movy.sx/",
    });
    const chunks: Buffer[] = [];
    let status = 0;
    req.on("response", (h) => { status = (h[":status"] as number) ?? 0; });
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => resolve({ status, data: Buffer.concat(chunks) }));
    req.on("error", reject);
    req.setTimeout(8000, () => { req.close(); reject(new Error("timeout")); });
    req.end();
  });
}

async function findLastSegment(host: string, basePath: string, quality: string): Promise<number> {
  const segName = (n: number) => `${basePath}seg-${n}-${quality}.m4s`;
  const exists = async (n: number) => {
    try {
      const { status } = await fetchH2Buffer(host, segName(n));
      return status === 200;
    } catch { return false; }
  };
  let lo = 1, hi = 4000;
  if (!(await exists(1))) return 0;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (await exists(mid)) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY) {
    console.warn(`\n[bibox-web] VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are not set for mode "${mode}". The app will refuse to start; see README.\n`);
  }
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: "cdn-proxy",
        configureServer(server) {
          const playlistCache = new Map<string, string>();

          server.middlewares.use("/hls-gen", async (req, res, next) => {
            const m = req.url?.match(/^\/([^/]+)(\/vd\/[^/]+)\/([\w-]+)\.m3u8/);
            if (!m) return next();
            const [, host, basePath, quality] = m as unknown as [string, string, string, string];
            const cacheKey = `${host}${basePath}/${quality}`;
            const cached = playlistCache.get(cacheKey);
            if (cached) {
              res.writeHead(200, { "content-type": "application/vnd.apple.mpegurl", "access-control-allow-origin": "*" });
              res.end(cached);
              return;
            }
            try {
              const totalSegs = await findLastSegment(host, basePath + "/", quality);
              if (totalSegs === 0) { res.writeHead(404); res.end("no segments"); return; }
              let m3u8 = "#EXTM3U\n#EXT-X-VERSION:7\n#EXT-X-TARGETDURATION:4\n#EXT-X-MEDIA-SEQUENCE:0\n#EXT-X-PLAYLIST-TYPE:VOD\n";
              m3u8 += `#EXT-X-MAP:URI="/cdn-proxy/${host}${basePath}/init-${quality}.mp4"\n`;
              for (let i = 1; i <= totalSegs; i++) {
                m3u8 += `#EXTINF:4.000,\n/cdn-proxy/${host}${basePath}/seg-${i}-${quality}.m4s\n`;
              }
              m3u8 += "#EXT-X-ENDLIST\n";
              playlistCache.set(cacheKey, m3u8);
              res.writeHead(200, { "content-type": "application/vnd.apple.mpegurl", "access-control-allow-origin": "*" });
              res.end(m3u8);
            } catch (e) {
              res.writeHead(502);
              res.end(String(e));
            }
          });

          server.middlewares.use("/cdn-proxy", (req, res, next) => {
            const match = req.url?.match(/^\/([^/]+)(\/.*)/);
            if (!match) return next();
            const [, host, path] = match as unknown as [string, string, string];
            const cdnHost = CDN_HOSTS.includes(host!) ? host! : CDN_HOSTS[0]!;
            proxyH2(cdnHost, path, res);
          });
        },
      },
    ],
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    resolve: { alias: [{ find: /^@\//, replacement: "/src/" }] },
    build: { chunkSizeWarningLimit: 600, assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined) },
    server: {
      proxy: {
        "/movy-api": {
          target: "https://www.movy.sx",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/movy-api/, ""),
        },
        "/stream-api": {
          target: "https://api.wecollege.net",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/stream-api/, ""),
          headers: { Origin: "https://www.movy.sx", Referer: "https://www.movy.sx/" },
        },
        "/db-api": {
          target: "https://db.wecollege.net",
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/db-api/, ""),
          headers: { Origin: "https://www.movy.sx", Referer: "https://www.movy.sx/" },
        },
      },
    },
  };
});
