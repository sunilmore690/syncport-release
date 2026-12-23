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

// "Syncport-macOS.dmg" in release v0.3.0 -> "Syncport-0.3.0-macOS.dmg"
export function versionedName(release, name) {
  const version = (release?.tag_name || "").replace(/^v/, "");
  return version ? name.replace("Syncport-", `Syncport-${version}-`) : name;
}

// The release's file for this download: the name with the version first, else the plain name.
function findAsset(release, name) {
  if (!release || release === "error") return undefined;
  const byName = (n) => (release.assets || []).find((a) => a.name === n);
  return byName(versionedName(release, name)) || byName(name);
}

// Direct link to a file in this release; falls back to latest/download when unknown.
export function assetUrl(release, name) {
  return findAsset(release, name)?.browser_download_url || downloadUrl(name);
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
  return Object.fromEntries(ALL_ASSETS.map((n) => [n, release === "error" || !!findAsset(release, n)]));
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

// /releases (not /releases/latest) so a release marked "pre-release" still counts.
export const RELEASE_API = `https://api.github.com/repos/${REPO}/releases?per_page=1`;

// Returns the newest release JSON, null when none is published,
// or "error" when GitHub can't be asked (rate limit, offline, timeout).
export async function fetchRelease(fetchFn = globalThis.fetch) {
  try {
    const opts = { headers: { Accept: "application/vnd.github+json" } };
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opts.signal = AbortSignal.timeout(5000);
    const res = await fetchFn(RELEASE_API, opts);
    if (res.status === 404) return null;
    if (!res.ok) return "error";
    const list = await res.json();
    return Array.isArray(list) && list.length ? list[0] : null;
  } catch {
    return "error";
  }
}

export const FORM_ENDPOINT = "https://api.web3forms.com/submit";
const FORM_KEY = "9920bf0f-6cc0-440e-8289-47e49bf3ebe9"; // Web3Forms keys are public by design.
const NETWORK_ERROR = "Couldn't send — check your connection and try again.";

export function buildPayload(fields) {
  return {
    ...fields,
    access_key: FORM_KEY,
    subject: formSubject(fields.type, fields.name),
    replyto: fields.email,
    from_name: "Syncport website",
  };
}

export async function submitFeedback(payload, fetchFn = globalThis.fetch) {
  try {
    const res = await fetchFn(FORM_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.success === true) return { ok: true, message: "Thanks! I'll reply soon." };
    return { ok: false, message: data.message || NETWORK_ERROR };
  } catch {
    return { ok: false, message: NETWORK_ERROR };
  }
}
