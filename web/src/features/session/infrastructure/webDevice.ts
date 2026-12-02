import type { DeviceDescription } from "../domain/account";

const installKey = "bibox.install-id";

/** 32 random hex characters minted once per browser, kept in localStorage (services.dart `_installId`). */
function installId(): string {
  try {
    const existing = localStorage.getItem(installKey);
    if (existing && /^[0-9a-f]{32}$/.test(existing)) return existing;
  } catch {
    // storage blocked: a fresh id per load
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  try {
    localStorage.setItem(installKey, id);
  } catch {
    // ignore
  }
  return id;
}

function browserName(ua: string): string {
  if (/Edg\//.test(ua)) return "Edge";
  if (/OPR\//.test(ua)) return "Opera";
  if (/Firefox\//.test(ua)) return "Firefox";
  if (/Chrome\//.test(ua) || /CriOS\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Browser";
}

function osName(ua: string): string {
  if (/iPhone|iPad|iPod/.test(ua)) return "iOS";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X/.test(ua)) return "macOS";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux/.test(ua)) return "Linux";
  return "";
}

export function describeThisBrowser(): DeviceDescription {
  const ua = navigator.userAgent;
  return { id: installId(), name: browserName(ua), platform: "web", osVersion: osName(ua), appVersion: __APP_VERSION__ };
}
