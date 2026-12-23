import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchRelease, assetUrl, availability } from "../assets/logic.js";

const res = (status, body = {}) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test("fetchRelease returns the newest release, pre-releases included", async () => {
  const r = await fetchRelease(res(200, [{ tag_name: "v0.1.0-beta", prerelease: true, assets: [] }]));
  assert.equal(r.tag_name, "v0.1.0-beta");
});

test("fetchRelease returns null when the repo has no releases (empty list)", async () => {
  assert.equal(await fetchRelease(res(200, [])), null);
});

test("assetUrl uses the release's own download URL, else the latest/download link", () => {
  const rel = { assets: [{ name: "Syncport-macOS.dmg", browser_download_url: "https://github.com/x/releases/download/v0.1.0-beta/Syncport-macOS.dmg" }] };
  assert.equal(assetUrl(rel, "Syncport-macOS.dmg"), "https://github.com/x/releases/download/v0.1.0-beta/Syncport-macOS.dmg");
  assert.equal(assetUrl("error", "Syncport-macOS.dmg"),
    "https://github.com/sunilmore690/syncport-release/releases/latest/download/Syncport-macOS.dmg");
});

test("a file with the version in its name is preferred over the plain name", () => {
  const asset = (name) => ({ name, browser_download_url: `https://github.com/x/${name}` });
  const rel = { tag_name: "v0.3.0", assets: [asset("Syncport-macOS.dmg"), asset("Syncport-0.3.0-macOS.dmg")] };
  assert.equal(assetUrl(rel, "Syncport-macOS.dmg"), "https://github.com/x/Syncport-0.3.0-macOS.dmg");
  const only = { tag_name: "v0.3.0", assets: [asset("Syncport-0.3.0-Linux.deb")] };
  assert.equal(availability(only)["Syncport-Linux.deb"], true);
  assert.equal(availability(only)["Syncport-macOS.dmg"], false);
});

test("fetchRelease returns null when no release exists (404)", async () => {
  assert.equal(await fetchRelease(res(404)), null);
});

test("fetchRelease returns 'error' on rate limit (403)", async () => {
  assert.equal(await fetchRelease(res(403)), "error");
});

test("fetchRelease returns 'error' when the network fails", async () => {
  assert.equal(await fetchRelease(async () => { throw new TypeError("Failed to fetch"); }), "error");
});

test("fetchRelease asks for the newest release of any kind", async () => {
  let url;
  await fetchRelease(async (u) => { url = u; return { ok: false, status: 404, json: async () => ({}) }; });
  assert.equal(url, "https://api.github.com/repos/sunilmore690/syncport-release/releases?per_page=1");
});
