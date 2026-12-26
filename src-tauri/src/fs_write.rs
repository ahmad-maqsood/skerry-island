//! Writing a file so that a crash or power cut leaves the old content or the new, never half of it.

use std::{
    ffi::OsString,
    fs::{self, File},
    io::{self, Write},
    path::Path,
    sync::atomic::{AtomicU64, Ordering},
};

static NEXT_TEMPORARY: AtomicU64 = AtomicU64::new(0);

/// Writes beside `path`, flushes to disk, then renames over it. Creates missing folders.
pub(crate) fn write_atomic(path: &Path, content: impl AsRef<[u8]>) -> io::Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    // A name of its own for each call, so two writers never share a temporary file.
    let mut name = OsString::from(path.as_os_str());
    name.push(format!(".{}.tmp", NEXT_TEMPORARY.fetch_add(1, Ordering::Relaxed)));
    let temporary = Path::new(&name);
    let written = File::create(temporary)
        .and_then(|mut file| {
            file.write_all(content.as_ref())?;
            file.sync_all()
        })
        .and_then(|()| fs::rename(temporary, path));
    if written.is_err() {
        let _ = fs::remove_file(temporary);
    }
    written
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn replaces_the_file_and_leaves_no_temporary() {
        let folder = std::env::temp_dir().join(format!("skerry-fs-write-{}", std::process::id()));
        let _ = fs::remove_dir_all(&folder);
        let path = folder.join("nested").join("settings.json");
        assert!(write_atomic(&path, "old").is_ok());
        assert!(write_atomic(&path, "new").is_ok());
        assert_eq!(fs::read_to_string(&path).ok().as_deref(), Some("new"));
        assert_eq!(fs::read_dir(folder.join("nested")).map(Iterator::count).ok(), Some(1));
        let _ = fs::remove_dir_all(&folder);
    }
}
