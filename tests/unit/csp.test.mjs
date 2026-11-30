import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// CI never runs the real app, so this guards the policy's shape: loosening it, or dropping a
// source the app needs, has to be a deliberate change here too.
const config = JSON.parse(readFileSync(new URL("../../src-tauri/tauri.conf.json", import.meta.url), "utf8"));
const policy = new Map(
  String(config.app.security.csp ?? "").split(";").map((part) => part.trim().split(/\s+/))
    .map(([name, ...sources]) => [name, sources]),
);

test("only the app's own scripts run, with no plugins or frames", () => {
  assert.deepEqual(policy.get("default-src"), ["'self'"]);
  assert.deepEqual(policy.get("script-src"), ["'self'"]);
  assert.deepEqual(policy.get("object-src"), ["'none'"]);
  assert.deepEqual(policy.get("frame-src"), ["'none'"]);
});

test("the sources the app needs stay allowed, and nothing remote", () => {
  // Covers, notification logos, clipboard and file thumbnails arrive from Rust as data URLs.
  assert.ok(policy.get("img-src").includes("data:"));
  // Tauri commands and channels.
  assert.ok(policy.get("connect-src").includes("ipc:"));
  assert.ok(policy.get("connect-src").includes("http://ipc.localhost"));
  const remote = [...policy.values()].flat().filter((source) => /^(\*|https?:)/.test(source));
  assert.deepEqual(remote, ["http://ipc.localhost"]);
});
