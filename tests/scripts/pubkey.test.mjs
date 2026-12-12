import test from "node:test";
import assert from "node:assert/strict";
import { describePubkeyProblem } from "../../scripts/release/pubkey.mjs";

const encode = (text) => Buffer.from(text, "utf8").toString("base64");
const VALID = encode("untrusted comment: minisign public key: 1234ABCD\nRWQabcdefghijklmnopqrstuvwxyz0123456789ABCD\n");

test("a key in the form `tauri signer generate` writes is accepted", () => {
  assert.equal(describePubkeyProblem(VALID), null);
  assert.equal(describePubkeyProblem(`  ${VALID}\n`), null);
});

test("empty, missing and non-base64 keys are rejected", () => {
  for (const value of ["", "   ", undefined, null, "~/.tauri/skerry.key.pub", `${VALID}\n${VALID}`]) {
    assert.notEqual(describePubkeyProblem(value), null, String(value));
  }
});

test("base64 that is not a minisign public key file is rejected", () => {
  assert.match(describePubkeyProblem(encode("hello world")), /untrusted comment/);
  assert.match(describePubkeyProblem(encode("untrusted comment: minisign public key: 1234\n")), /malformed/);
  assert.match(describePubkeyProblem(encode("untrusted comment: minisign public key: 1234\nnot a key\n")), /malformed/);
});
