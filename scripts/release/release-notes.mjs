// Writes the description of a GitHub release from what is already in the repository: what's new
// since the previous release, the installers with their SHA-256 checksums, how to verify them,
// and a link to the full comparison. release.mjs uses it when publishing; run it by hand to
// preview a description:
//
//   node scripts/release/release-notes.mjs [--tag v0.1.0] [--since v0.1.0|latest] [--out notes.md]
//                                          [--no-ai] [--require-ai]
//
// "What's new" comes from, in this order:
//   1. a hand-written docs/releases/vX.Y.Z.md, which always wins;
//   2. a plain-language summary written by the Gemini API (ai-notes.mjs), when GEMINI_API_KEY is set;
//   3. the commit subjects grouped into Added / Fixed / Changed / Maintenance, when there is no key
//      or the AI step fails. A release is never stopped by the AI step.
// --since sets the release to compare with ("latest" is the newest stable tag). --no-ai skips step 2;
// --require-ai fails unless the notes were written by the AI (to test the key).
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { generateChanges } from "./ai-notes.mjs";

const REPO = process.env.GITHUB_REPOSITORY ?? "ahmad-maqsood/skerry-island";
/** Said when the AI finds nothing a person using the app would notice. */
const NOTHING_NOTICEABLE = "Small behind-the-scenes improvements to keep Skerry running smoothly.";
/** The most commits listed when there is no earlier release to start from. */
const FIRST_RELEASE_LIMIT = 50;

/** [major, minor, patch, prerelease] of "v1.2.3" or "1.2.3-beta.1"; null if it is not a version. */
export function parseVersion(tag) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/.exec(tag.trim());
  return match ? [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ?? ""] : null;
}

/** Negative if a is the older version; a release is newer than its own pre-releases. */
export function compareVersions(a, b) {
  const [left, right] = [parseVersion(a), parseVersion(b)];
  for (let part = 0; part < 3; part++) if (left[part] !== right[part]) return left[part] - right[part];
  if (left[3] === right[3]) return 0;
  if (!left[3]) return 1;
  if (!right[3]) return -1;
  return left[3] < right[3] ? -1 : 1;
}

/**
 * The release this one follows: the newest tag below it. A stable release skips pre-releases, so
 * its notes cover everything since the last stable one; a pre-release follows any earlier tag.
 */
export function previousTag(tag, tags) {
  const prerelease = Boolean(parseVersion(tag)?.[3]);
  return tags
    .filter((other) => parseVersion(other) && other !== tag && compareVersions(other, tag) < 0 && (prerelease || !parseVersion(other)[3]))
    .sort(compareVersions)
    .at(-1) ?? null;
}

/** The newest release that is not a pre-release; null when there is none. */
export function latestStableTag(tags) {
  return tags.filter((tag) => parseVersion(tag) && !parseVersion(tag)[3]).sort(compareVersions).at(-1) ?? null;
}

const MAINTENANCE = /^(docs?|chore|ci|build|test|tests|style|refactor|perf)(\([^)]*\))?!?:\s*/i;
const FIXED = /^(fix|fixes|fixed|resolve|correct|repair|prevent|stop)\b/i;
const ADDED = /^(add|adds|added|introduce|support|allow|enable|let|show|pop|new)\b/i;
/** Commits that say nothing to a user of the release. */
const SKIPPED = /^(merge\b|bump\b|release\b|initial\b|revert "?merge|docs: refresh screenshots)/i;
/** Changes to documentation, CI and tooling: real work, but not something the app does differently. */
const BEHIND_THE_SCENES = /^(document|clarify|note|expand)\b|\b(CI|workflows?|screenshots?|license|licensing|readme)\b/i;

/** One commit line as [hash, subject], sorted into a group; null for the ones to leave out. */
export function classify(subject) {
  const text = subject.trim();
  if (!text || SKIPPED.test(text)) return null;
  const prefix = MAINTENANCE.exec(text);
  if (prefix) return { group: "Maintenance", text: text.slice(prefix[0].length) };
  if (BEHIND_THE_SCENES.test(text)) return { group: "Maintenance", text };
  const typed = /^(feat|feature)(\([^)]*\))?!?:\s*/i.exec(text);
  const plain = typed ? text.slice(typed[0].length) : text;
  if (/^fix(\([^)]*\))?!?:\s*/i.test(plain)) return { group: "Fixed", text: plain.replace(/^fix(\([^)]*\))?!?:\s*/i, "") };
  if (typed || ADDED.test(plain)) return { group: "Added", text: plain };
  if (FIXED.test(plain)) return { group: "Fixed", text: plain };
  return { group: "Changed", text: plain };
}

const upper = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const GROUPS = ["Added", "Fixed", "Changed", "Maintenance"];

/** The "What's new" Markdown from `git log` lines of "hash<TAB>subject". */
export function changesMarkdown(logLines, repo = REPO) {
  const groups = Object.fromEntries(GROUPS.map((name) => [name, []]));
  const seen = new Set();
  for (const line of logLines) {
    const [hash, ...rest] = line.split("\t");
    const entry = classify(rest.join("\t"));
    if (!entry || seen.has(entry.text.toLowerCase())) continue;
    seen.add(entry.text.toLowerCase());
    groups[entry.group].push(`- ${upper(entry.text)} ([\`${hash}\`](https://github.com/${repo}/commit/${hash}))`);
  }
  const sections = GROUPS.filter((name) => groups[name].length > 0).map((name) => `### ${name}\n\n${groups[name].join("\n")}`);
  return sections.length > 0 ? sections.join("\n\n") : "Maintenance and internal improvements.";
}

const FILE_KINDS = [
  [/_x64-setup\.exe$/, "Windows installer (64-bit). Recommended; in-app updates use it too."],
  [/\.msi$/, "Windows MSI installer (64-bit), for managed or scripted installs."],
];

/** The Markdown table of installers and their checksums; `assets` is [{ name, sha256 }]. */
export function downloadsTable(assets) {
  const rows = assets.map(({ name, sha256 }) => {
    const kind = FILE_KINDS.find(([pattern]) => pattern.test(name))?.[1] ?? "Release file.";
    return `| \`${name}\` | ${kind} | \`${sha256}\` |`;
  });
  return ["| File | What it is | SHA-256 |", "| --- | --- | --- |", ...rows].join("\n");
}

/** The whole description of a release. */
export function descriptionMarkdown({ repo = REPO, tag, changes, assets = [], previous = null }) {
  const prerelease = Boolean(parseVersion(tag)?.[3]);
  const first = assets[0]?.name ?? "Skerry-setup.exe";
  const parts = [
    prerelease ? "> **Pre-release.** In-app updates ignore it; install it by hand to try it." : "",
    `## What's new\n\n${changes.trim()}`,
  ];
  if (assets.length > 0) {
    parts.push(
      `## Downloads\n\n${downloadsTable(assets)}`,
      "Already running Skerry? Open **Settings → About** and it updates itself; there is nothing to download.",
      `To check a download, compare its hash with the table (or \`SHA256SUMS.txt\`):\n\n\`\`\`powershell\nGet-FileHash .\\${first} -Algorithm SHA256\n\`\`\``,
    );
  }
  parts.push(previous
    ? `**Full changelog**: [${previous}...${tag}](https://github.com/${repo}/compare/${previous}...${tag})`
    : `**Full history**: [commits up to ${tag}](https://github.com/${repo}/commits/${tag})`);
  return `${parts.filter(Boolean).join("\n\n")}\n`;
}

function git(args) {
  const result = spawnSync("git", args, { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : "";
}

/** The git log arguments for the commits of a release: everything after `previous`, or the latest ones. */
export function commitRange(previous) {
  return previous ? [`${previous}..HEAD`] : ["-n", String(FIRST_RELEASE_LIMIT), "HEAD"];
}

/**
 * The "What's new" text for a tag without the AI: the hand-written file if there is one, else the
 * git history grouped by kind. `source` says which ("file" or "commits"). `previous` overrides the
 * release to compare with.
 */
export function changesFor(tag, { notesFile = `docs/releases/${tag}.md`, repo = REPO, previous: since } = {}) {
  const previous = since === undefined ? previousTag(tag, tagList()) : since;
  if (existsSync(notesFile)) return { changes: readFileSync(notesFile, "utf8").trim(), previous, source: "file" };
  const lines = git(["log", "--no-merges", "--format=%h%x09%s", ...commitRange(previous)]).split("\n").filter(Boolean);
  return { changes: changesMarkdown(lines, repo), previous, source: "commits" };
}

/** A warning that shows up as an annotation on a GitHub Actions run, and as plain text elsewhere. */
function warn(message) {
  console.log(`${process.env.GITHUB_ACTIONS ? "::warning::" : "Warning: "}${message}`);
}

/**
 * The "What's new" text for a release: a hand-written file, else the AI's plain-language summary,
 * else the commit list (see the top of this file). `source` is "file", "ai" or "commits". Nothing
 * here throws because of the AI: a missing key or a failed request leaves the commit list in place.
 * `base` and `generate` can be replaced (for tests).
 */
export async function changesForRelease(tag, { env = process.env, previous, base = changesFor(tag, { previous }), generate = generateChanges } = {}) {
  if (base.source === "file" || env.RELEASE_NOTES_AI?.toLowerCase() === "off") return base;
  if (!env.GEMINI_API_KEY?.trim()) {
    warn("GEMINI_API_KEY is not set, so the release description lists the raw commits. Add the secret to get plain-language notes.");
    return base;
  }
  try {
    const written = await generate({ range: commitRange(base.previous), version: tag.replace(/^v/, ""), previous: base.previous, env });
    return { ...base, changes: written || NOTHING_NOTICEABLE, source: "ai" };
  } catch (error) {
    warn(`The AI release notes failed (${error.message}), so the release description lists the raw commits instead.`);
    return base;
  }
}

function tagList() {
  return git(["tag", "--list", "v*"]).split("\n").filter(Boolean);
}

async function main(args) {
  const option = (name) => args[args.indexOf(name) + 1];
  const tag = args.includes("--tag") ? option("--tag") : `v${JSON.parse(readFileSync("package.json", "utf8")).version}`;
  const since = args.includes("--since") ? option("--since") : undefined;
  const previous = since === "latest" ? latestStableTag(tagList()) : since;
  const env = args.includes("--no-ai") ? { ...process.env, RELEASE_NOTES_AI: "off" } : process.env;
  const { changes, previous: compared, source } = await changesForRelease(tag, { env, previous });
  if (args.includes("--require-ai") && source !== "ai") {
    throw new Error(source === "file" ? `docs/releases/${tag}.md exists, so the AI is not used for ${tag}.` : "The release notes were not written by the AI; see the warning above.");
  }
  console.error(`What's new written from: ${source === "ai" ? "the AI summary" : source === "file" ? `docs/releases/${tag}.md` : "the commit list"}.`);
  const text = descriptionMarkdown({ tag, changes, previous: compared });
  if (args.includes("--out")) writeFileSync(option("--out"), text);
  else process.stdout.write(text);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(`\n✗ ${error.message}`);
    process.exit(1);
  });
}
