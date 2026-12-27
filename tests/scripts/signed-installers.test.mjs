import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { parseReleaseArgs } from "../../scripts/release/release.mjs";
import { useSignedInstallers } from "../../scripts/release/signed-installers.mjs";

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "skerry-signed-"));
  const signed = mkdtempSync(join(tmpdir(), "skerry-signed-out-"));
  t.after(() => [root, signed].forEach((dir) => rmSync(dir, { recursive: true, force: true })));
  const installers = ["setup.exe", "package.msi"].map((name) => join(root, name));
  for (const path of installers) {
    writeFileSync(path, "unsigned");
    writeFileSync(`${path}.sig`, "old");
  }
  return { installers, signed };
}

test("signed installers replace the built ones and drop the stale updater signatures", (t) => {
  const { installers, signed } = fixture(t);
  writeFileSync(join(signed, "setup.exe"), "signed");
  writeFileSync(join(signed, "package.msi"), "signed");
  useSignedInstallers(installers, signed);
  for (const path of installers) {
    assert.equal(readFileSync(path, "utf8"), "signed");
    assert.equal(existsSync(`${path}.sig`), false);
  }
});

test("a missing signed installer changes nothing", (t) => {
  const { installers, signed } = fixture(t);
  writeFileSync(join(signed, "setup.exe"), "signed");
  assert.throws(() => useSignedInstallers(installers, signed), /package\.msi/);
  assert.equal(readFileSync(installers[0], "utf8"), "unsigned");
  assert.equal(existsSync(`${installers[0]}.sig`), true);
});

test("the release stages only accept sensible arguments", () => {
  assert.equal(parseReleaseArgs(["--stage", "build"]).stage, "build");
  assert.equal(parseReleaseArgs(["--stage", "publish", "--signed-dir", "out"]).signedDir, "out");
  assert.throws(() => parseReleaseArgs(["--stage", "sign"]), /build or publish/);
  assert.throws(() => parseReleaseArgs(["--stage", "publish"]), /go together/);
  assert.throws(() => parseReleaseArgs(["--stage", "build", "--signed-dir", "out"]), /go together/);
  assert.throws(() => parseReleaseArgs(["--stage", "build", "--nsis-only", "--no-upload"]), /full releases/);
});
