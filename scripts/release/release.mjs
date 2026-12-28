// Builds, signs and publishes a release that in-app updates can pick up.
//
// Usage:
//   pnpm release [--base-url <url>] [--no-upload] [--nsis-only]
//                [--stage build | --stage publish --signed-dir <dir>]
//   --nsis-only (with --no-upload) builds just the signed NSIS installer, for a quick trial.
//   --stage splits a release around Authenticode signing: "build" stops
//   after the build, "publish" takes the signed installers from --signed-dir and carries on.
//
// Required CI environment variables (repository secrets):
//   TAURI_SIGNING_PRIVATE_KEY           private key content (or path to key file)
//   TAURI_SIGNING_PRIVATE_KEY_PASSWORD  passphrase for private key (empty string if none)
//   TAURI_UPDATER_PUBKEY                public key matching the private key
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { changelogEntries, CHANGELOG_LIMIT } from "./changelog-json.mjs";
import { msiNames, msiVersion } from "./msi-version.mjs";
import { useSignedInstallers } from "./signed-installers.mjs";
import { changesForRelease, descriptionMarkdown } from "./release-notes.mjs";
import { DEFAULT_OUT as NOTICES, writeNotices } from "./third-party-notices.mjs";

const CONFIG = "src-tauri/tauri.conf.json";
const OVERLAY = "src-tauri/tauri.release.conf.json";
const CARGO = "src-tauri/Cargo.toml";
const RELEASE_DIR = resolve(process.env.CARGO_TARGET_DIR || "src-tauri/target", "release").replaceAll("\\", "/");
const BUNDLE_DIR = `${RELEASE_DIR}/bundle/nsis`;
const MSI_DIR = `${RELEASE_DIR}/bundle/msi`;
const MSI_OVERLAY = `${RELEASE_DIR}/msi-version.conf.json`;
const REPO = process.env.GITHUB_REPOSITORY ?? "ahmad-maqsood/skerry-island";
const releaseFeatures = JSON.parse(readFileSync("release-features.json", "utf8"));

export function validateSigningSecrets(env = process.env) {
  const missing = [];
  if (!env.TAURI_SIGNING_PRIVATE_KEY?.trim()) {
    missing.push("TAURI_SIGNING_PRIVATE_KEY");
  }
  if (env.TAURI_SIGNING_PRIVATE_KEY_PASSWORD === undefined) {
    missing.push("TAURI_SIGNING_PRIVATE_KEY_PASSWORD");
  }
  if (!env.TAURI_UPDATER_PUBKEY?.trim()) {
    missing.push("TAURI_UPDATER_PUBKEY");
  }
  if (missing.length > 0) {
    const list = missing.map((name) => `  - ${name}`).join("\n");
    throw new Error(
      `Missing required release secret(s):\n${list}\n` +
      "Configure them in Repository Settings -> Secrets and variables -> Actions."
    );
  }
}

function fail(message) {
  console.error(`\n✗ ${message}`);
  process.exit(1);
}

function run(command, commandArgs, options = {}) {
  const result = spawnSync(command, commandArgs, {
    stdio: options.capture ? "pipe" : "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
    windowsHide: true,
  });
  if (result.error) fail(`${command} failed: ${result.error.message}`);
  if (!options.allowFailure && result.status !== 0) {
    process.exit(result.status ?? 1);
  }
  return result;
}

/**
 * What the command line asks for. `--nsis-only` is a quick trial build: no MSI (which needs the
 * WiX tools and a second bundling pass) and no update manifest (which lists the MSI), so it can
 * never be published.
 */
export function parseReleaseArgs(args) {
  const baseFlag = args.indexOf("--base-url");
  const baseUrl = baseFlag >= 0 ? args[baseFlag + 1] : "";
  const upload = !args.includes("--no-upload");
  const nsisOnly = args.includes("--nsis-only");
  if (baseFlag >= 0 && (!baseUrl || !URL.canParse(baseUrl) || new URL(baseUrl).protocol !== "https:")) {
    throw new Error("--base-url requires a valid HTTPS URL.");
  }
  const stageFlag = args.indexOf("--stage");
  const stage = stageFlag >= 0 ? args[stageFlag + 1] : "";
  const signedFlag = args.indexOf("--signed-dir");
  const signedDir = signedFlag >= 0 ? args[signedFlag + 1] : "";
  if (stageFlag >= 0 && stage !== "build" && stage !== "publish") {
    throw new Error("--stage must be build or publish.");
  }
  if ((stage === "publish") !== Boolean(signedDir)) {
    throw new Error("--stage publish and --signed-dir <dir> go together.");
  }
  if (stage && nsisOnly) {
    throw new Error("--stage is for full releases; leave out --nsis-only.");
  }
  if (nsisOnly && upload) {
    throw new Error("--nsis-only is a trial build and cannot be published: the update manifest needs the MSI. Add --no-upload.");
  }
  return { baseUrl, upload, nsisOnly, ...(stage && { stage, signedDir }) };
}

/** Release notes, licence notices, the Tauri build (installers and updater signatures), plugins. */
async function build({ tag, version, nsisOnly, baseUrl, stateFile }) {
  // What's new: docs/releases/vX.Y.Z.md if someone wrote it, otherwise a plain-language summary
  // written by the AI (when GEMINI_API_KEY is set), otherwise the commits since the last release.
  // It is asked for here, before the long build, so a problem shows up early. It is the update
  // dialog's notes (latest.json) and the top of the release description.
  const { changes, previous } = nsisOnly ? { changes: "", previous: null } : await changesForRelease(tag);
  // Before the build: the installers carry this file (see prepare-release-config.mjs).
  try {
    writeNotices(NOTICES);
  } catch (error) {
    fail(error.message);
  }
  run("node", ["scripts/release/prepare-release-config.mjs"]);
  const configs = ["--config", OVERLAY];
  let wixVersion;
  try {
    wixVersion = nsisOnly ? undefined : msiVersion(version);
  } catch (error) {
    fail(error.message);
  }
  if (wixVersion) {
    mkdirSync(dirname(MSI_OVERLAY), { recursive: true });
    writeFileSync(MSI_OVERLAY, `${JSON.stringify({ bundle: { windows: { wix: { version: wixVersion } } } })}\n`);
    configs.push("--config", MSI_OVERLAY);
    console.log(`MSI version for ${version}: ${wixVersion}`);
  }
  run("pnpm", ["tauri", "build", "--ci", ...configs, "--bundles", nsisOnly ? "nsis" : "nsis,msi"]);

  if (releaseFeatures.plugins) {
    run("powershell", [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      "scripts/release/build-plugins.ps1",
      "-BaseUrl",
      baseUrl || `https://github.com/${REPO}/releases/download/${tag}`,
    ]);
    // The app refuses a published plugin index without this signature (plugin_host/signature.rs).
    if (!nsisOnly) run("pnpm", ["tauri", "signer", "sign", "artifacts/plugins/plugins-index.json"]);
  }

  mkdirSync(RELEASE_DIR, { recursive: true });
  writeFileSync(stateFile, JSON.stringify({ changes, previous }));
  return { changes, previous };
}

export async function runRelease() {
  let options;
  try {
    options = parseReleaseArgs(process.argv.slice(2));
    validateSigningSecrets(process.env);
  } catch (error) {
    fail(error.message);
  }
  const { baseUrl, upload, nsisOnly, stage, signedDir } = options;

  const version = JSON.parse(readFileSync(CONFIG, "utf8")).version;
  const pkgVersion = JSON.parse(readFileSync("package.json", "utf8")).version;
  const cargoVersion = readFileSync(CARGO, "utf8").match(/^version\s*=\s*"([^"]+)"/m)?.[1];

  if (!cargoVersion) fail(`Could not read the version from ${CARGO}.`);
  if (pkgVersion !== version || cargoVersion !== version) {
    fail(
      `Version mismatch: package.json=${pkgVersion}, Cargo.toml=${cargoVersion}, tauri.conf.json=${version}.\n` +
        "Bump all three to the same value before releasing.",
    );
  }

  const tag = `v${version}`;
  const changesFile = `${RELEASE_DIR}/release-changes.md`;
  const descriptionFile = `${RELEASE_DIR}/release-notes.md`;
  // What the publish stage needs from the build stage.
  const stateFile = `${RELEASE_DIR}/release-state.json`;

  if (upload) {
    const existing = run("gh", ["release", "view", tag, "--repo", REPO], { capture: true, allowFailure: true });
    if (existing.status === 0) {
      fail(`Release ${tag} already exists. Bump the version instead of replacing published update packages.`);
    }
  }

  const { changes, previous } = stage === "publish"
    ? JSON.parse(readFileSync(stateFile, "utf8"))
    : await build({ tag, version, nsisOnly, baseUrl, stateFile });
  if (stage === "build") {
    console.log(`\n✓ Built v${version}. Sign the installers, then run --stage publish.`);
    return;
  }

  const installer = readdirSync(BUNDLE_DIR).find((name) => name.endsWith(`_${version}_x64-setup.exe`));
  if (!installer) fail(`Missing installer in ${BUNDLE_DIR}.`);
  const installers = [`${BUNDLE_DIR}/${installer}`];
  if (!nsisOnly) {
    const msi = readdirSync(MSI_DIR).find((name) => msiNames(version).some((suffix) => name.endsWith(suffix)));
    if (!msi) fail(`Missing MSI installer in ${MSI_DIR}.`);
    installers.push(`${MSI_DIR}/${msi}`);
  }
  if (stage === "publish") {
    // Authenticode signing changed the files, so their updater signatures are made again.
    try {
      useSignedInstallers(installers, signedDir);
    } catch (error) {
      fail(error.message);
    }
    for (const path of installers) run("pnpm", ["tauri", "signer", "sign", path]);
  }
  if (!nsisOnly) {
    writeFileSync(changesFile, `${changes}\n`);
    const latestArgs = ["scripts/release/make-latest-json.mjs", "--notes-file", changesFile];
    if (baseUrl) latestArgs.push("--base-url", baseUrl);
    run("node", latestArgs);
  }
  const checksumPath = `${BUNDLE_DIR}/SHA256SUMS.txt`;
  writeFileSync(
    checksumPath,
    installers.map((path) => `${createHash("sha256").update(readFileSync(path)).digest("hex")}  ${path.split("/").pop()}`).join("\n") + "\n",
  );

  if (!upload) {
    console.log(nsisOnly
      ? `\n✓ Built v${version} as a trial (NSIS only, no update manifest): ${BUNDLE_DIR}.`
      : `\n✓ Built v${version}. NSIS: ${BUNDLE_DIR}; MSI: ${MSI_DIR} (--no-upload).`);
    return;
  }

  const pluginAssets = releaseFeatures.plugins
    ? readdirSync("artifacts/plugins")
        .filter((name) => name.endsWith(".zip") || name === "plugins-index.json" || name === "plugins-index.json.sig")
        .map((name) => `artifacts/plugins/${name}`)
    : [];
  const changelogPath = `${BUNDLE_DIR}/changelog.json`;
  const assets = [...installers, ...installers.map((path) => `${path}.sig`), `${BUNDLE_DIR}/latest.json`, changelogPath, checksumPath, NOTICES, ...pluginAssets];
  const revision = run("git", ["rev-parse", "HEAD"], { capture: true }).stdout.trim();
  const prerelease = version.includes("-");
  // The release description: what's new, the installers with their checksums, how to verify them.
  const described = installers.map((path) => ({ name: path.split("/").pop(), sha256: createHash("sha256").update(readFileSync(path)).digest("hex") }));
  const description = descriptionMarkdown({ tag, changes, assets: described, previous });
  writeFileSync(descriptionFile, description);
  // The history Settings → Changelog downloads: this release, then the ones already published.
  const published = JSON.parse(run("gh", ["api", `repos/${REPO}/releases?per_page=${CHANGELOG_LIMIT}`], { capture: true }).stdout);
  const current = {
    tag_name: tag,
    name: tag,
    body: description,
    published_at: new Date().toISOString(),
    html_url: `https://github.com/${REPO}/releases/tag/${tag}`,
    prerelease,
  };
  writeFileSync(changelogPath, `${JSON.stringify(changelogEntries(current, published))}\n`);
  console.log(`\nRelease description (${descriptionFile}):\n\n${readFileSync(descriptionFile, "utf8")}`);

  run("gh", [
    "release",
    "create",
    tag,
    "--repo",
    REPO,
    "--target",
    revision,
    "--draft",
    ...(prerelease ? ["--prerelease"] : []),
    "--title",
    tag,
    "--notes-file",
    descriptionFile,
    ...assets,
  ]);

  const releaseId = run("gh", ["release", "view", tag, "--repo", REPO, "--json", "databaseId", "--jq", ".databaseId"], {
    capture: true,
  }).stdout.trim();
  const remote = JSON.parse(run("gh", ["api", `repos/${REPO}/releases/${releaseId}`], { capture: true }).stdout);
  for (const path of assets) {
    const name = path.split("/").pop();
    const asset = remote.assets.find((entry) => entry.name === name);
    const digest = `sha256:${createHash("sha256").update(readFileSync(path)).digest("hex")}`;
    if (!asset || asset.state !== "uploaded" || asset.digest !== digest) {
      fail(`Uploaded asset verification failed for ${name}. The release remains a draft.`);
    }
  }

  run("gh", [
    "release",
    "edit",
    tag,
    "--repo",
    REPO,
    "--draft=false",
    ...(prerelease ? ["--prerelease", "--latest=false"] : ["--latest"]),
  ]);
  console.log(`\n✓ Published ${tag}${prerelease ? " as a pre-release" : ""}.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runRelease().catch((error) => fail(error.message));
}
