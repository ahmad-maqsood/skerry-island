// Gathers what the AI reads to write a release description: for every commit in the release, its
// message and the start of each changed file's diff, cut into batches small enough for one request.
// Files that may hold secrets, lock files and images are never read or sent.
import { spawnSync } from "node:child_process";

/**
 * Characters of evidence in one request (about 40,000 tokens, far inside what the model reads). A
 * release of a few dozen commits fits in one request; every extra part is another request that
 * can fail, so parts are only made when the release is really big.
 */
export const BATCH_LIMIT = 150_000;
/** The most commits read; a release bigger than this should have been split. */
const COMMIT_LIMIT = 400;
const DIFF_PER_FILE = 700;
const FILES_WITH_DIFF = 6;
const FILES_LISTED = 15;

const NOISE = /^(bump version|release v\d|docs: refresh screenshots)/i;
const SENSITIVE_FILE = /(^|\/)(\.env[^/]*|[^/]*\.(key|pem|pfx|p12|jks|keystore)|[^/]*(secret|credential)[^/]*)$/i;
const NOT_WORTH_SENDING = [
  "pnpm-lock.yaml", "Cargo.lock", "*.svg", "*.png", "*.jpg", "*.ico", "*.icns", "*.woff2", "*.mp3", "*.wav",
].map((pattern) => `:(exclude,glob)**/${pattern}`);

export function gitText(args) {
  const result = spawnSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return result.status === 0 ? result.stdout : "";
}

/** Commits from `git log --format=%x1e%h%x1f%s%x1f%b`; version bumps and the like are left out. */
export function parseLog(text) {
  return text
    .split("\x1e")
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const [sha, subject = "", ...body] = record.split("\x1f");
      return { sha, subject: subject.trim(), body: body.join("\x1f").trim().slice(0, 600) };
    })
    .filter((commit) => commit.sha && !NOISE.test(commit.subject));
}

/** Source files first: they say what the app does. Docs and tests say the least. */
const priority = (path) => (/^(src|src-tauri\/src)\//.test(path) ? 0 : /^(tests|docs)\//.test(path) || /\.md$/.test(path) ? 2 : 1);

/** The files of one commit's patch as [{ path, patch? }]: a short excerpt for the most useful few. */
export function splitPatch(patch) {
  const files = patch
    .split(/^diff --git /m)
    .slice(1)
    .map((chunk) => ({ path: /^a\/(.+?) b\//.exec(chunk)?.[1] ?? "", hunks: chunk.slice(Math.max(chunk.indexOf("\n@@"), 0)).trim() }))
    .filter(({ path }) => path && !SENSITIVE_FILE.test(path))
    .sort((a, b) => priority(a.path) - priority(b.path));
  return files.slice(0, FILES_LISTED).map(({ path, hunks }, index) => (
    index < FILES_WITH_DIFF && hunks ? { path, patch: hunks.slice(0, DIFF_PER_FILE) } : { path }
  ));
}

/** One record per commit: its message, the longer text under it, and its changed files. */
export function collectEvidence(range, { git = gitText } = {}) {
  const commits = parseLog(git(["log", "--no-merges", "--format=%x1e%h%x1f%s%x1f%b", ...range])).slice(0, COMMIT_LIMIT);
  return commits.map((commit) => ({
    commit: commit.sha,
    message: commit.subject,
    details: commit.body,
    files: splitPatch(git(["show", "--format=", "--unified=1", "--no-color", "--no-ext-diff", commit.sha, "--", ".", ...NOT_WORTH_SENDING])),
  }));
}

const size = (item) => JSON.stringify(item).length;

/** The item cut down, step by step, until it fits in one batch. Its message is the last thing to go. */
function fit(item, limit) {
  let candidate = item;
  if (size(candidate) > limit) candidate = { ...item, files: item.files.map(({ path }) => ({ path })) };
  if (size(candidate) > limit) candidate = { ...candidate, details: candidate.details.slice(0, 400), files: candidate.files.slice(0, 20) };
  return size(candidate) > limit ? { commit: item.commit, message: item.message.slice(0, 300) } : candidate;
}

/** Commits grouped, in order, into batches of at most `limit` characters; none is dropped. */
export function batchEvidence(items, limit = BATCH_LIMIT) {
  const batches = [];
  let current = [];
  let used = 2;
  for (const item of items) {
    const fitted = fit(item, limit);
    const length = size(fitted) + 1;
    if (current.length > 0 && used + length > limit) {
      batches.push(current);
      current = [];
      used = 2;
    }
    current.push(fitted);
    used += length;
  }
  if (current.length > 0) batches.push(current);
  return batches;
}
