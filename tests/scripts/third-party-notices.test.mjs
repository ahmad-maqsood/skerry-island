import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { linkedCrates, noticeTexts, renderNotices } from "../../scripts/release/third-party-notices.mjs";

const pkg = (name, extra = {}) => ({ name, version: "1.0.0", license: "MIT", authors: [], url: `https://example.com/${name}`, notices: [], ...extra });

test("licence and notice files are read, source files are not", () => {
  const directory = mkdtempSync(path.join(tmpdir(), "skerry-notices-"));
  try {
    writeFileSync(path.join(directory, "LICENSE-MIT"), "MIT text\r\n");
    writeFileSync(path.join(directory, "NOTICE"), "notice text");
    writeFileSync(path.join(directory, "license.rs"), "code");
    writeFileSync(path.join(directory, "README.md"), "readme");
    mkdirSync(path.join(directory, "LICENSES"));
    writeFileSync(path.join(directory, "LICENSES", "Apache-2.0.txt"), "Apache text");
    assert.deepEqual(noticeTexts(directory).map((notice) => notice.text).sort(), ["Apache text", "MIT text", "notice text"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("only normal dependencies of the workspace are listed", () => {
  const node = (id, deps) => ({ id, deps: deps.map(([name, kind]) => ({ pkg: name, dep_kinds: [{ kind }] })) });
  const metadata = {
    workspace_members: ["app"],
    packages: ["app", "linked", "deeper", "builder", "tester"].map((id) => ({ id, source: id === "app" ? null : "registry" })),
    resolve: { nodes: [node("app", [["linked", null], ["builder", "build"], ["tester", "dev"]]), node("linked", [["deeper", null]])] },
  };
  assert.deepEqual(linkedCrates(metadata).map((crate) => crate.id), ["linked", "deeper"]);
});

test("a text shared by two packages is printed once", () => {
  const notices = [{ file: "LICENSE", text: "shared text" }];
  const { text, bare } = renderNotices([["npm packages", [pkg("a", { notices }), pkg("b", { notices }), pkg("c")]]]);
  assert.equal(text.split("shared text").length, 2);
  assert.equal(text.match(/Texts: \[1\]/g).length, 2);
  assert.deepEqual(bare, ["c@1.0.0"]);
});

test("a package with no declared licence stops the release", () => {
  assert.throws(() => renderNotices([["Rust crates", [pkg("x", { license: "" })]]]), /x@1\.0\.0 declares no licence/);
});
