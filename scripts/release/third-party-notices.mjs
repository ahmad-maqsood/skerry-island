// Writes THIRD-PARTY-NOTICES.txt: every npm package and Rust crate that ships in a Skerry build,
// with its version, licence and the licence and notice files it carries. The list comes from the
// lockfiles of the build being made, so it is generated for each release and never committed.
//
// Usage: node scripts/release/third-party-notices.mjs [--out <file>]
// Needs `pnpm install` to have run, and cargo on PATH.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_OUT = "src-tauri/THIRD-PARTY-NOTICES.txt";
const TARGET = "x86_64-pc-windows-msvc";
const MANIFESTS = ["src-tauri/Cargo.toml", "plugins/Cargo.toml"];
const NOTICE_FILE = /^(licen[sc]e|copying|copyright|notice|unlicense)([-_.].*)?$/i;

function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, shell: process.platform === "win32" });
  if (result.status !== 0) throw new Error(`${command} ${args.join(" ")} failed:\n${result.error?.message ?? result.stderr}`);
  return result.stdout;
}

/** The licence and notice files at the top of a package folder, and in a LICENSES folder. */
export function noticeTexts(directory) {
  const files = [];
  for (const entry of readdirSync(directory).sort()) {
    const full = path.join(directory, entry);
    if (statSync(full).isDirectory()) {
      if (/^licen[sc]es$/i.test(entry)) files.push(...readdirSync(full).sort().map((name) => path.join(full, name)));
    } else if (NOTICE_FILE.test(entry) && !/\.(rs|js|ts|json)$/i.test(entry)) {
      files.push(full);
    }
  }
  return files
    .filter((file) => statSync(file).isFile())
    .map((file) => ({ file: path.basename(file), text: readFileSync(file, "utf8").replace(/\r\n/g, "\n").trim() }));
}

/**
 * The third-party crates linked into a workspace's own packages: normal dependencies only, so
 * build scripts' and tests' dependencies are left out.
 */
export function linkedCrates(metadata) {
  const nodes = new Map(metadata.resolve.nodes.map((node) => [node.id, node]));
  const seen = new Set();
  const queue = [...metadata.workspace_members];
  while (queue.length) {
    const id = queue.pop();
    if (seen.has(id)) continue;
    seen.add(id);
    for (const dep of nodes.get(id)?.deps ?? []) {
      if (dep.dep_kinds.some((kind) => kind.kind === null)) queue.push(dep.pkg);
    }
  }
  // Workspace members and path crates have no `source`: they are Skerry's own.
  return metadata.packages.filter((pkg) => seen.has(pkg.id) && pkg.source);
}

function rustPackages() {
  return MANIFESTS.filter((manifest) => existsSync(manifest)).flatMap((manifest) => {
    const metadata = JSON.parse(run("cargo", ["metadata", "--format-version", "1", "--locked", "--filter-platform", TARGET, "--manifest-path", manifest]));
    return linkedCrates(metadata).map((pkg) => ({
      name: pkg.name,
      version: pkg.version,
      license: pkg.license ?? (pkg.license_file ? `See ${path.basename(pkg.license_file)}` : ""),
      authors: pkg.authors ?? [],
      url: `https://crates.io/crates/${pkg.name}/${pkg.version}`,
      directory: path.dirname(pkg.manifest_path),
    }));
  });
}

function npmPackages() {
  const byLicense = JSON.parse(run("pnpm", ["licenses", "list", "--prod", "--json"]));
  return Object.values(byLicense).flat().flatMap((pkg) =>
    pkg.paths.map((directory) => {
      const manifest = JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8"));
      const author = typeof manifest.author === "string" ? manifest.author : manifest.author?.name;
      return {
        name: manifest.name,
        version: manifest.version,
        license: pkg.license === "Unknown" ? "" : pkg.license,
        authors: author ? [author] : [],
        url: `https://www.npmjs.com/package/${manifest.name}/v/${manifest.version}`,
        directory,
      };
    }),
  );
}

/**
 * The file's text. A licence or notice shared word for word by several packages is printed once and
 * named by number. Throws for a package that declares no licence.
 */
export function renderNotices(sections) {
  const texts = new Map();
  const lines = [
    "THIRD-PARTY NOTICES",
    "",
    "Skerry includes the third-party software listed below. Each component stays under its own",
    "licence. Source code for each version is available at the address given with it.",
  ];
  const bare = [];
  for (const [title, packages] of sections) {
    lines.push("", "=".repeat(78), title, "=".repeat(78));
    const unique = new Map(packages.map((pkg) => [`${pkg.name}@${pkg.version}`, pkg]));
    for (const [id, pkg] of [...unique].sort(([a], [b]) => a.localeCompare(b))) {
      if (!pkg.license) throw new Error(`${id} declares no licence. Check it before shipping it.`);
      lines.push("", id, `  Licence: ${pkg.license}`);
      if (pkg.authors.length) lines.push(`  Authors: ${pkg.authors.join(", ")}`);
      lines.push(`  Source: ${pkg.url}`);
      const numbers = pkg.notices.map(({ text }) => {
        if (!texts.has(text)) texts.set(text, texts.size + 1);
        return texts.get(text);
      });
      if (numbers.length) lines.push(`  Texts: ${numbers.map((number) => `[${number}]`).join(" ")}`);
      else {
        bare.push(id);
        lines.push("  Texts: the package ships no licence file; see the licence named above.");
      }
    }
  }
  lines.push("", "=".repeat(78), "LICENCE AND NOTICE TEXTS", "=".repeat(78));
  for (const [text, number] of texts) lines.push("", "-".repeat(78), `[${number}]`, "-".repeat(78), text);
  return { text: `${lines.join("\n")}\n`, bare };
}

export function writeNotices(out = DEFAULT_OUT) {
  const withTexts = (packages) => packages.map((pkg) => ({ ...pkg, notices: noticeTexts(pkg.directory) }));
  const { text, bare } = renderNotices([
    ["npm packages", withTexts(npmPackages())],
    ["Rust crates", withTexts(rustPackages())],
  ]);
  writeFileSync(out, text);
  console.log(`Wrote ${out} (${Math.round(text.length / 1024)} KB).`);
  if (bare.length) console.warn(`::warning::No licence file in ${bare.length} package(s): ${bare.join(", ")}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf("--out");
  writeNotices(index >= 0 ? process.argv[index + 1] : DEFAULT_OUT);
}
