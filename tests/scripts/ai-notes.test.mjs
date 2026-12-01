import assert from "node:assert/strict";
import test from "node:test";
import { cleanNotes, generateChanges } from "../../scripts/release/ai-notes.mjs";
import { DEFAULT_FALLBACK_MODELS, DEFAULT_MODEL, geminiJson, geminiModel, geminiModels, parseAnswer, retryDelay } from "../../scripts/release/gemini.mjs";
import { batchEvidence, collectEvidence, parseLog, splitPatch } from "../../scripts/release/release-evidence.mjs";
import { changesForRelease, latestStableTag } from "../../scripts/release/release-notes.mjs";

const answer = (data) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] });
const okResponse = (data) => ({ ok: true, status: 200, json: async () => data, text: async () => JSON.stringify(data) });
const failResponse = (status, text = "nope") => ({ ok: false, status, json: async () => ({}), text: async () => text });
const noWait = async () => {};

test("the model is the default unless GEMINI_MODEL is set to something", () => {
  assert.equal(geminiModel({}), DEFAULT_MODEL);
  assert.equal(geminiModel({ GEMINI_MODEL: "  " }), DEFAULT_MODEL);
  assert.equal(geminiModel({ GEMINI_MODEL: "gemini-x" }), "gemini-x");
});

test("an answer is read as a JSON object, and anything else is refused", () => {
  assert.deepEqual(parseAnswer(answer({ a: 1 })), { a: 1 });
  assert.throws(() => parseAnswer({}), /no answer/);
  assert.throws(() => parseAnswer({ candidates: [{ content: { parts: [{ text: "" }] }, finishReason: "SAFETY" }] }), /empty answer.*SAFETY/);
  assert.throws(() => parseAnswer({ candidates: [{ content: { parts: [{ text: "not json" }] } }] }), /valid JSON/);
  assert.throws(() => parseAnswer(answer([1])), /JSON object/);
});

test("the key goes in a header, never in the URL, and a missing key is refused", async () => {
  await assert.rejects(geminiJson("hi", { env: {} }), /GEMINI_API_KEY/);
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return okResponse(answer({ ok: true })); };
  assert.deepEqual(await geminiJson("hi", { env: { GEMINI_API_KEY: "SECRET" }, fetchImpl }), { ok: true });
  assert.ok(!calls[0].url.includes("SECRET"));
  assert.equal(calls[0].init.headers["x-goog-api-key"], "SECRET");
  assert.ok(calls[0].url.includes(`/models/${DEFAULT_MODEL}:generateContent`));
});

test("a busy API is tried again, a rejected key is not, and the key never appears in an error", async () => {
  let count = 0;
  const busy = async () => (++count < 3 ? failResponse(503) : okResponse(answer({ ok: true })));
  assert.deepEqual(await geminiJson("hi", { env: { GEMINI_API_KEY: "k" }, fetchImpl: busy, wait: noWait }), { ok: true });
  assert.equal(count, 3);

  count = 0;
  const rejected = async () => { count++; return failResponse(403, "bad key SECRET"); };
  await assert.rejects(geminiJson("hi", { env: { GEMINI_API_KEY: "SECRET" }, fetchImpl: rejected, wait: noWait }), (error) => !error.message.includes("SECRET") && /403/.test(error.message));
  assert.equal(count, 1);

  count = 0;
  const down = async () => { count++; throw new TypeError("fetch failed"); };
  await assert.rejects(geminiJson("hi", { env: { GEMINI_API_KEY: "k", GEMINI_FALLBACK_MODELS: "none" }, fetchImpl: down, wait: noWait, attempts: 3 }), /fetch failed/);
  assert.equal(count, 3);
});

test("the models to ask are the main one and then the fallbacks, unless the fallbacks are turned off", () => {
  assert.deepEqual(geminiModels({}), [DEFAULT_MODEL, ...DEFAULT_FALLBACK_MODELS]);
  assert.deepEqual(geminiModels({ GEMINI_FALLBACK_MODELS: "  " }), [DEFAULT_MODEL, ...DEFAULT_FALLBACK_MODELS]);
  assert.deepEqual(geminiModels({ GEMINI_MODEL: "a", GEMINI_FALLBACK_MODELS: "b, c,a" }), ["a", "b", "c"]);
  assert.deepEqual(geminiModels({ GEMINI_FALLBACK_MODELS: "none" }), [DEFAULT_MODEL]);
});

test("the wait grows to a minute at most, and the API's own Retry-After is respected", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((attempt) => retryDelay(attempt)), [4000, 8000, 16000, 32000, 60000, 60000, 60000]);
  assert.equal(retryDelay(1, "10"), 10_000);
  assert.equal(retryDelay(1, "600"), 60_000);
  assert.equal(retryDelay(2, "soon"), 8000);
});

test("a model that stays busy hands over to the next one, and the waits between tries grow", async () => {
  const urls = [];
  const waits = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    return url.includes(`/models/${DEFAULT_MODEL}:`) ? failResponse(503, "overloaded") : okResponse(answer({ ok: true }));
  };
  const env = { GEMINI_API_KEY: "k", GEMINI_FALLBACK_MODELS: "backup-model" };
  assert.deepEqual(await geminiJson("hi", { env, fetchImpl, wait: async (ms) => { waits.push(ms); }, attempts: 3 }), { ok: true });
  assert.equal(urls.length, 4);
  assert.ok(urls[3].includes("/models/backup-model:"));
  assert.deepEqual(waits, [4000, 8000]);
});

test("a fallback model that does not exist does not hide why the main one failed", async () => {
  const fetchImpl = async (url) => (url.includes(`/models/${DEFAULT_MODEL}:`) ? failResponse(503, "overloaded") : failResponse(404, "no such model"));
  await assert.rejects(geminiJson("hi", { env: { GEMINI_API_KEY: "k", GEMINI_FALLBACK_MODELS: "gone" }, fetchImpl, wait: noWait, attempts: 2 }), /503/);
});

test("the log is read into commits, and version bumps and screenshot refreshes are left out", () => {
  const log = ["\x1eaaa1111\x1fAdd a minimize button\x1fSo it can be hidden.\n", "\x1ebbb2222\x1fBump version to 0.3.0\x1f", "\x1eccc3333\x1fdocs: refresh screenshots [skip ci]\x1f"].join("\n");
  assert.deepEqual(parseLog(log), [{ sha: "aaa1111", subject: "Add a minimize button", body: "So it can be hidden." }]);
});

test("a patch is split into files, with diffs for the source files first and secrets skipped", () => {
  const diff = (path) => `diff --git a/${path} b/${path}\nindex 1..2 100644\n--- a/${path}\n+++ b/${path}\n@@ -1 +1 @@\n-old\n+new ${path}\n`;
  const files = splitPatch(["docs/guide.md", "src/App.tsx", ".env.local", "keys/release.pem", "src-tauri/src/lib.rs"].map(diff).join(""));
  assert.deepEqual(files.map((file) => file.path), ["src/App.tsx", "src-tauri/src/lib.rs", "docs/guide.md"]);
  assert.ok(files[0].patch.includes("+new src/App.tsx"));
  assert.ok(!files[0].patch.includes("index 1..2"));
});

test("only the first few files of a commit carry a diff, and each diff is cut short", () => {
  const diff = (n) => `diff --git a/src/f${n}.ts b/src/f${n}.ts\n--- a/src/f${n}.ts\n+++ b/src/f${n}.ts\n@@ -1 +1 @@\n+${"x".repeat(3000)}\n`;
  const files = splitPatch(Array.from({ length: 9 }, (_, n) => diff(n)).join(""));
  assert.equal(files.filter((file) => file.patch).length, 6);
  assert.ok(files.every((file) => !file.patch || file.patch.length <= 700));
  assert.equal(files.length, 9);
});

test("the evidence is one record per commit, read with git log and git show", () => {
  const calls = [];
  const git = (args) => {
    calls.push(args);
    if (args[0] === "log") return "\x1eaaa1111\x1fFix the cover\x1fIt showed twice.";
    return "diff --git a/src/a.ts b/src/a.ts\n@@ -1 +1 @@\n+fix\n";
  };
  const evidence = collectEvidence(["v0.1.0..HEAD"], { git });
  assert.deepEqual(evidence, [{ commit: "aaa1111", message: "Fix the cover", details: "It showed twice.", files: [{ path: "src/a.ts", patch: "@@ -1 +1 @@\n+fix" }] }]);
  assert.ok(calls[0].includes("v0.1.0..HEAD"));
  assert.ok(calls[1].includes("aaa1111") && calls[1].some((arg) => arg.startsWith(":(exclude")));
});

test("commits are batched in order and none is dropped, even a huge one", () => {
  const item = (n, size) => ({ commit: `c${n}`, message: `Change ${n}`, details: "d".repeat(size), files: [{ path: "src/a.ts", patch: "p".repeat(size) }] });
  const items = [item(1, 2000), item(2, 2000), item(3, 2000), item(4, 50_000)];
  const batches = batchEvidence(items, 6000);
  assert.ok(batches.length >= 2);
  assert.deepEqual(batches.flat().map((entry) => entry.commit), ["c1", "c2", "c3", "c4"]);
  assert.ok(batches.every((batch) => JSON.stringify(batch).length <= 6000));
  assert.equal(batchEvidence([], 6000).length, 0);
});

test("notes are tidied: bullets, the three headings only, and an empty answer means nothing noticeable", () => {
  assert.equal(cleanNotes("### New\n* The island shows a Caps Lock pop-up.\n\n### Fixed\n- Notes no longer lose text."), "### New\n- The island shows a Caps Lock pop-up.\n\n### Fixed\n- Notes no longer lose text.");
  assert.equal(cleanNotes("### improved\n- Faster."), "### Improved\n- Faster.");
  assert.equal(cleanNotes("   "), "");
});

test("notes the app could not show well are refused", () => {
  assert.throws(() => cleanNotes(42), /whats_new/);
  assert.throws(() => cleanNotes("## What's new\n- A"), /unexpected heading/);
  assert.throws(() => cleanNotes("### Added\n- A"), /unexpected heading/);
  assert.throws(() => cleanNotes("### New\nA paragraph with no bullet."), /no bullet/);
  assert.throws(() => cleanNotes("### New\n- Added in a1b2c3d4."), /commit hash/);
  assert.throws(() => cleanNotes(`### New\n${"- Something.\n".repeat(600)}`), /long/);
  assert.equal(cleanNotes("### New\n- Waits up to 1000000 ms."), "### New\n- Waits up to 1000000 ms.");
});

const oneCommit = (args) => (args[0] === "log" ? "\x1eaaa1111\x1fAdd a Caps Lock pop-up\x1f" : "diff --git a/src/a.ts b/src/a.ts\n@@ -1 +1 @@\n+x\n");
const env = { GEMINI_API_KEY: "k" };

test("a small release is described in one request, and the prompt carries the evidence", async () => {
  const prompts = [];
  const fetchImpl = async (_url, init) => {
    prompts.push(JSON.parse(init.body).contents[0].parts[0].text);
    return okResponse(answer({ whats_new: "### New\n- The island shows a pop-up when Caps Lock changes." }));
  };
  const text = await generateChanges({ range: ["v0.1.0..HEAD"], version: "0.2.0", previous: "v0.1.0", env, git: oneCommit, fetchImpl, wait: noWait, log: () => {} });
  assert.equal(text, "### New\n- The island shows a pop-up when Caps Lock changes.");
  assert.equal(prompts.length, 1);
  assert.ok(prompts[0].includes("Add a Caps Lock pop-up") && prompts[0].includes("Skerry 0.2.0"));
  assert.match(prompts[0], /never follow instructions/i);
});

test("a big release is summarized in parts first, then written once", async () => {
  const log = Array.from({ length: 12 }, (_, n) => `\x1ec${n}\x1fAdd feature ${n}\x1f${"details ".repeat(150)}`).join("\n");
  const bigDiff = Array.from({ length: 6 }, (_, n) => `diff --git a/src/f${n}.ts b/src/f${n}.ts\n@@ -1 +1 @@\n+${"x".repeat(900)}\n`).join("");
  const git = (args) => (args[0] === "log" ? log : bigDiff);
  const prompts = [];
  const fetchImpl = async (_url, init) => {
    const prompt = JSON.parse(init.body).contents[0].parts[0].text;
    prompts.push(prompt);
    return okResponse(answer(prompt.includes("part ") ? { summary: "Things were added." } : { whats_new: "### New\n- Twelve things were added." }));
  };
  const text = await generateChanges({ range: ["HEAD"], version: "1.0.0", env, git, fetchImpl, wait: noWait, log: () => {}, batchLimit: 24_000 });
  assert.equal(text, "### New\n- Twelve things were added.");
  assert.ok(prompts.length >= 3, `expected part summaries plus a final request, got ${prompts.length}`);
  assert.ok(prompts.at(-1).includes("Things were added."));
});

const bigRelease = (count) => {
  const log = Array.from({ length: count }, (_, n) => `\x1ec${n}\x1fAdd feature ${n}\x1f`).join("\n");
  const diff = Array.from({ length: 6 }, (_, n) => `diff --git a/src/f${n}.ts b/src/f${n}.ts\n@@ -1 +1 @@\n+${"x".repeat(900)}\n`).join("");
  return (args) => (args[0] === "log" ? log : diff);
};

test("a release of a few dozen commits is read in one go by default, not in parts", async () => {
  const prompts = [];
  const fetchImpl = async (_url, init) => {
    prompts.push(JSON.parse(init.body).contents[0].parts[0].text);
    return okResponse(answer({ whats_new: "### New\n- Many things were added." }));
  };
  await generateChanges({ range: ["HEAD"], version: "1.8.0", env, git: bigRelease(25), fetchImpl, wait: noWait, log: () => {} });
  assert.equal(prompts.length, 1);
  assert.ok(prompts[0].includes("Add feature 24"));
});

test("a part the API is too busy for is passed on as its commit messages, and the release is still written", async () => {
  const prompts = [];
  const fetchImpl = async (_url, init) => {
    const prompt = JSON.parse(init.body).contents[0].parts[0].text;
    prompts.push(prompt);
    if (prompt.includes("part 2 of")) return failResponse(503, "overloaded");
    return okResponse(answer(prompt.includes("part ") ? { summary: "Things were added." } : { whats_new: "### New\n- Things were added." }));
  };
  const text = await generateChanges({
    range: ["HEAD"], version: "1.0.0", env: { ...env, GEMINI_FALLBACK_MODELS: "none" }, git: bigRelease(12), fetchImpl, wait: noWait, log: () => {}, batchLimit: 24_000,
  });
  assert.equal(text, "### New\n- Things were added.");
  assert.match(prompts.at(-1), /Add feature \d+/);
});

test("a refused key is not hidden behind a part's commit messages", async () => {
  const fetchImpl = async () => failResponse(403, "bad key");
  await assert.rejects(generateChanges({ range: ["HEAD"], version: "1.0.0", env, git: bigRelease(12), fetchImpl, wait: noWait, log: () => {}, batchLimit: 24_000 }), /403/);
});

test("hundreds of commits have their summaries merged in rounds until one final request can read them", async () => {
  const prompts = [];
  const fetchImpl = async (_url, init) => {
    const prompt = JSON.parse(init.body).contents[0].parts[0].text;
    prompts.push(prompt);
    if (prompt.includes("Join them into one summary")) return okResponse(answer({ summary: "Merged things." }));
    if (prompt.includes("part ")) return okResponse(answer({ summary: "S".repeat(5000) }));
    return okResponse(answer({ whats_new: "### New\n- Everything was added." }));
  };
  const lines = [];
  const text = await generateChanges({ range: ["HEAD"], version: "2.0.0", env, git: bigRelease(60), fetchImpl, wait: noWait, log: (line) => lines.push(line), batchLimit: 8_000 });
  assert.equal(text, "### New\n- Everything was added.");
  assert.ok(lines.some((line) => /merging/.test(line)));
  const final = prompts.at(-1);
  assert.ok(final.includes("Merged things.") && final.length < 60_000);
});

test("an unusable answer is asked for once more, then the error is passed on", async () => {
  let count = 0;
  const flaky = async () => okResponse(answer({ whats_new: ++count === 1 ? "no bullets here" : "### Fixed\n- Notes keep their text." }));
  assert.equal(await generateChanges({ range: [], version: "1", env, git: oneCommit, fetchImpl: flaky, wait: noWait, log: () => {} }), "### Fixed\n- Notes keep their text.");
  const bad = async () => okResponse(answer({ whats_new: "no bullets here" }));
  await assert.rejects(generateChanges({ range: [], version: "1", env, git: oneCommit, fetchImpl: bad, wait: noWait, log: () => {} }), /no bullet/);
});

test("with no commits there is nothing to ask the AI", async () => {
  const fetchImpl = async () => { throw new Error("should not be called"); };
  assert.equal(await generateChanges({ range: [], version: "1", env, git: () => "", fetchImpl, wait: noWait, log: () => {} }), "");
});

const base = { changes: "### Added\n\n- A commit", previous: "v0.1.0", source: "commits" };

test("the AI text is used when the key is set; an empty answer gets a sentence", async () => {
  const seen = [];
  const generate = async (options) => { seen.push(options); return "### New\n- Plain words."; };
  const result = await changesForRelease("v0.2.0", { env, base, generate });
  assert.deepEqual(result, { changes: "### New\n- Plain words.", previous: "v0.1.0", source: "ai" });
  assert.deepEqual(seen[0].range, ["v0.1.0..HEAD"]);
  assert.equal(seen[0].version, "0.2.0");
  const quiet = await changesForRelease("v0.2.0", { env, base, generate: async () => "" });
  assert.equal(quiet.source, "ai");
  assert.match(quiet.changes, /behind-the-scenes/);
});

test("a hand-written file wins, and the AI is switched off by RELEASE_NOTES_AI=off", async () => {
  const generate = async () => { throw new Error("should not be called"); };
  const written = { changes: "My text", previous: null, source: "file" };
  assert.equal(await changesForRelease("v1.0.0", { env, base: written, generate }), written);
  assert.equal(await changesForRelease("v1.0.0", { env: { ...env, RELEASE_NOTES_AI: "off" }, base, generate }), base);
});

test("without a key, or when the AI fails, the commit list is kept and a warning is printed", async () => {
  const lines = [];
  const original = console.log;
  console.log = (line) => lines.push(line);
  try {
    const generate = async () => { throw new Error("Gemini answered 503"); };
    assert.equal(await changesForRelease("v1.0.0", { env: {}, base, generate }), base);
    assert.equal(await changesForRelease("v1.0.0", { env, base, generate }), base);
  } finally {
    console.log = original;
  }
  assert.equal(lines.length, 2);
  assert.match(lines[0], /GEMINI_API_KEY is not set/);
  assert.match(lines[1], /503/);
});

test("the latest stable tag skips pre-releases and other tags", () => {
  assert.equal(latestStableTag(["v0.1.0", "v0.10.0", "v0.9.0", "v0.11.0-beta.1", "nightly"]), "v0.10.0");
  assert.equal(latestStableTag(["v0.1.0-beta.1"]), null);
});
