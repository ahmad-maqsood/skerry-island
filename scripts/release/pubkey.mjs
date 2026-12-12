// Checks the shape of the updater public key before a release is built with it.
//
// `tauri signer generate` writes a `.pub` file that already holds the key in the form the updater
// wants: the base64 text of a two line minisign public key file,
//   untrusted comment: minisign public key: <id>
//   RW<base64 key>
// tauri-plugin-updater fails to start on a key that is not in that form ("panics on launch"), so a
// wrong secret (a file path, the private key, a key with extra lines) is caught here, before an
// installer is signed and published with it.

/** What is wrong with `pubkey`, or null when it has the shape the updater expects. */
export function describePubkeyProblem(pubkey) {
  const text = String(pubkey ?? "").trim();
  if (!text) return "it is empty";
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(text)) {
    return "it is not one line of base64 (use the content of the .pub file, not its path or the private key)";
  }
  const decoded = Buffer.from(text, "base64").toString("utf8");
  const lines = decoded.split(/\r?\n/).filter(Boolean);
  if (!lines[0]?.startsWith("untrusted comment:")) {
    return "it does not decode to a minisign public key file (no \"untrusted comment:\" line)";
  }
  if (lines.length < 2 || !/^RW[A-Za-z0-9+/]+={0,2}$/.test(lines[1])) {
    return "the minisign key line after the comment is missing or malformed";
  }
  return null;
}
