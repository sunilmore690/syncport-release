import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPayload, submitFeedback } from "../assets/logic.js";

const fields = { name: "Asha", email: "asha@example.com", type: "Bug", message: "Crash on start", os: "macOS 15", app_version: "0.1.0", botcheck: "" };

test("buildPayload adds key, subject, reply-to and sender name", () => {
  const p = buildPayload(fields);
  assert.equal(p.access_key, "9920bf0f-6cc0-440e-8289-47e49bf3ebe9");
  assert.equal(p.subject, "Syncport beta: Bug from Asha");
  assert.equal(p.replyto, "asha@example.com");
  assert.equal(p.from_name, "Syncport website");
  assert.equal(p.message, "Crash on start");
  assert.equal(p.os, "macOS 15");
});

test("submitFeedback posts JSON to Web3Forms and reports success", async () => {
  let call;
  const r = await submitFeedback(buildPayload(fields), async (url, opts) => {
    call = { url, opts };
    return { json: async () => ({ success: true, message: "Email sent" }) };
  });
  assert.deepEqual(r, { ok: true, message: "Thanks! I'll reply soon." });
  assert.equal(call.url, "https://api.web3forms.com/submit");
  assert.equal(call.opts.method, "POST");
  assert.equal(call.opts.headers["Content-Type"], "application/json");
  assert.equal(JSON.parse(call.opts.body).subject, "Syncport beta: Bug from Asha");
});

test("submitFeedback reports the service's error message", async () => {
  const r = await submitFeedback(buildPayload(fields), async () => ({ json: async () => ({ success: false, message: "Invalid access key" }) }));
  assert.deepEqual(r, { ok: false, message: "Invalid access key" });
});

test("submitFeedback reports a network failure", async () => {
  const r = await submitFeedback(buildPayload(fields), async () => { throw new TypeError("Failed to fetch"); });
  assert.deepEqual(r, { ok: false, message: "Couldn't send — check your connection and try again." });
});

test("submitFeedback treats a non-JSON reply as failure", async () => {
  const r = await submitFeedback(buildPayload(fields), async () => ({ json: async () => { throw new SyntaxError("bad"); } }));
  assert.equal(r.ok, false);
});
