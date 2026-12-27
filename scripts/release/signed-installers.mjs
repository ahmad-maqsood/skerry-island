// Puts the Authenticode-signed installers where the unsigned ones were built.
import { copyFileSync, existsSync, rmSync } from "node:fs";
import { basename, join } from "node:path";

/**
 * Overwrites each installer with the file of the same name in `signedDir`, and removes its old
 * updater signature, which no longer matches. Changes nothing unless every installer is there.
 */
export function useSignedInstallers(installers, signedDir) {
  const signed = installers.map((path) => join(signedDir, basename(path)));
  const missing = signed.filter((path) => !existsSync(path));
  if (missing.length > 0) {
    throw new Error(`Missing signed installer(s): ${missing.join(", ")}.`);
  }
  installers.forEach((path, index) => {
    copyFileSync(signed[index], path);
    rmSync(`${path}.sig`, { force: true });
  });
}
