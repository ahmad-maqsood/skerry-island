import { saveUpdateBackup } from "./api.ts";
import { collectConfigStorage } from "./storage.ts";

/**
 * Copies the settings aside before an update installs, so a version that misreads them can be undone
 * by importing the copy. Never fails: an update is not held back by a backup that could not be made.
 */
export async function backupBeforeUpdate(): Promise<void> {
  try {
    await saveUpdateBackup(collectConfigStorage(false));
  } catch (error) {
    console.error("Could not back up the settings before the update", error);
  }
}
