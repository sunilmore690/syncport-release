import { test } from "node:test";
import assert from "node:assert/strict";
import { fetchRelease } from "../assets/logic.js";

const res = (status, body = {}) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test("fetchRelease returns release JSON on 200", async () => {
  const r = await fetchRelease(res(200, { tag_name: "v0.1.0", assets: [] }));
  assert.equal(r.tag_name, "v0.1.0");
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

test("fetchRelease asks the latest-release API", async () => {
  let url;
  await fetchRelease(async (u) => { url = u; return { ok: false, status: 404, json: async () => ({}) }; });
  assert.equal(url, "https://api.github.com/repos/sunilmore690/syncport-release/releases/latest");
});
