import { test } from "node:test";
import assert from "node:assert/strict";
import { detectOS, availability, versionLabel, formSubject, downloadUrl } from "../assets/logic.js";

test("detectOS", () => {
  assert.equal(detectOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "mac");
  assert.equal(detectOS("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "windows");
  assert.equal(detectOS("Mozilla/5.0 (X11; Linux x86_64)"), "linux");
  assert.equal(detectOS("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), "mobile");
  assert.equal(detectOS("Mozilla/5.0 (Linux; Android 14; Pixel 8)"), "mobile");
  assert.equal(detectOS("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel"), "mac");
  assert.equal(detectOS("Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)"), "unknown");
  assert.equal(detectOS(""), "unknown");
});

test("availability", () => {
  assert.deepEqual(Object.values(availability(null)), [false, false, false, false]);
  assert.deepEqual(Object.values(availability("error")), [true, true, true, true]);
  const a = availability({ assets: [{ name: "Syncport-macOS.dmg" }] });
  assert.equal(a["Syncport-macOS.dmg"], true);
  assert.equal(a["Syncport-Windows-Setup.exe"], false);
});

test("versionLabel", () => {
  assert.equal(versionLabel({ tag_name: "v0.2.0", published_at: "2026-12-21T10:00:00Z" }), "v0.2.0 · Dec 21, 2026");
  assert.equal(versionLabel(null), "");
  assert.equal(versionLabel("error"), "");
});

test("formSubject", () => {
  assert.equal(formSubject("Bug", "  Asha "), "Syncport beta: Bug from Asha");
  assert.equal(formSubject("Feedback", ""), "Syncport beta: Feedback from a tester");
});

test("downloadUrl", () => {
  assert.equal(downloadUrl("Syncport-macOS.dmg"),
    "https://github.com/sunilmore690/syncport-release/releases/latest/download/Syncport-macOS.dmg");
});
