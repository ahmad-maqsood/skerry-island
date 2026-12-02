//! A copy of the settings taken just before an update installs, so a version that misreads them
//! can be undone by importing the copy (Settings → Backup & transfer).

use std::{fs, path::Path};
use super::transaction;

/// Inside the app data folder.
pub(super) const DIR: &str = "backups";
const PREFIX: &str = "skerry-config-before-update-";
/// Copies kept; older ones are deleted as new ones are saved.
const KEEP: usize = 3;

/// The file name for a copy made at `exported_at` (an ISO time such as `2026-12-02T10:11:12.345Z`).
/// Names sort by time.
pub(super) fn file_name(exported_at: &str) -> Result<String, String> {
    let stamp: String = exported_at.get(..19).ok_or("Invalid backup time")?.chars().filter(|c| *c != ':').collect();
    if !stamp.chars().all(|c| c.is_ascii_digit() || c == '-' || c == 'T') { return Err("Invalid backup time".into()); }
    Ok(format!("{PREFIX}{stamp}.json"))
}

/// The oldest of `names` to delete so that `keep` remain. Only files this feature wrote count.
pub(super) fn surplus(mut names: Vec<String>, keep: usize) -> Vec<String> {
    names.retain(|name| name.starts_with(PREFIX) && name.ends_with(".json"));
    names.sort();
    let extra = names.len().saturating_sub(keep);
    names.truncate(extra);
    names
}

/// Writes the copy into `dir` and removes the surplus older ones.
pub(super) fn save(dir: &Path, name: &str, bytes: &[u8]) -> Result<(), String> {
    transaction::write(&dir.join(name), Some(bytes))?;
    let names = fs::read_dir(dir).map_err(|e| e.to_string())?
        .filter_map(|entry| entry.ok()?.file_name().into_string().ok())
        .collect();
    for old in surplus(names, KEEP) {
        // Best effort: a copy that stays is harmless, and the new one is already saved.
        let _ = fs::remove_file(dir.join(old));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{file_name, surplus};

    #[test]
    fn names_are_safe_and_sort_by_time() {
        assert_eq!(file_name("2026-12-02T10:11:12.345Z").as_deref(), Ok("skerry-config-before-update-2026-12-02T101112.json"));
        assert!(file_name("2026-12-02T10:11:12.345Z").unwrap() < file_name("2026-12-10T09:00:00.000Z").unwrap());
        assert!(file_name("short").is_err());
        assert!(file_name("..\\..\\evil..............").is_err(), "no path characters get into a name");
    }

    #[test]
    fn the_oldest_copies_go_and_other_files_stay() {
        let names = |list: &[&str]| list.iter().map(|name| name.to_string()).collect::<Vec<_>>();
        let found = names(&[
            "skerry-config-before-update-2026-12-03T100000.json",
            "notes.json",
            "skerry-config-before-update-2026-12-01T100000.json",
            "skerry-config-before-update-2026-12-04T100000.json",
            "skerry-config-before-update-2026-12-02T100000.json",
        ]);
        assert_eq!(surplus(found.clone(), 3), names(&["skerry-config-before-update-2026-12-01T100000.json"]));
        assert!(surplus(found, 4).is_empty());
        assert!(surplus(names(&["notes.json"]), 0).is_empty(), "files of other kinds are never deleted");
    }
}
