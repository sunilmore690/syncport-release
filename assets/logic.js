// Pure helpers for the Syncport site. No DOM access here, so they run under node --test.

const REPO = "sunilmore690/syncport-release";

export const ASSETS = {
  mac: ["Syncport-macOS.dmg"],
  windows: ["Syncport-Windows-Setup.exe"],
  linux: ["Syncport-Linux.AppImage", "Syncport-Linux.deb"],
};

const ALL_ASSETS = Object.values(ASSETS).flat();

export function downloadUrl(name) {
  return `https://github.com/${REPO}/releases/latest/download/${name}`;
}

// Order matters: phones first (iOS says "like Mac OS X", Android says "Linux").
export function detectOS(userAgent = "", platform = "") {
  const ua = userAgent || "";
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return "mobile";
  if (/CrOS/.test(ua)) return "unknown";
  if (/Macintosh|Mac OS X/.test(ua) || /^Mac/.test(platform)) return "mac";
  if (/Windows/.test(ua)) return "windows";
  if (/Linux|X11/.test(ua)) return "linux";
  return "unknown";
}

// release: GitHub release JSON, null (no release yet) or "error" (couldn't ask).
// On "error" assume files exist, so an API hiccup never blocks a download.
export function availability(release) {
  const present = new Set(
    release && release !== "error" ? (release.assets || []).map((a) => a.name) : [],
  );
  return Object.fromEntries(ALL_ASSETS.map((n) => [n, release === "error" || present.has(n)]));
}

export function versionLabel(release) {
  if (!release || release === "error" || !release.tag_name) return "";
  const date = release.published_at
    ? new Date(release.published_at).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
      })
    : "";
  return date ? `${release.tag_name} · ${date}` : release.tag_name;
}

export function formSubject(type, name) {
  const who = (name || "").trim() || "a tester";
  return `Syncport beta: ${type} from ${who}`;
}

export const RELEASE_API = `https://api.github.com/repos/${REPO}/releases/latest`;

// Returns the latest release JSON, null when none is published (404),
// or "error" when GitHub can't be asked (rate limit, offline, timeout).
export async function fetchRelease(fetchFn = globalThis.fetch) {
  try {
    const opts = { headers: { Accept: "application/vnd.github+json" } };
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opts.signal = AbortSignal.timeout(5000);
    const res = await fetchFn(RELEASE_API, opts);
    if (res.status === 404) return null;
    if (!res.ok) return "error";
    return await res.json();
  } catch {
    return "error";
  }
}
