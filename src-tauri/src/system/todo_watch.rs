//! Tells the island when a synced daily Markdown file changes, so it does not have to keep
//! reading it. The folder is watched, not the file: editors often save by renaming a new file
//! over the old one.

use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use std::{
    collections::HashMap,
    ffi::OsStr,
    path::Path,
    sync::{
        atomic::{AtomicU32, Ordering},
        Mutex, PoisonError,
    },
};
use tauri::Emitter;

const CHANGED_EVENT: &str = "todo-file-changed";

static NEXT_ID: AtomicU32 = AtomicU32::new(1);
static WATCHERS: Mutex<Option<HashMap<u32, RecommendedWatcher>>> = Mutex::new(None);

fn concerns(event: &Event, name: &OsStr) -> bool {
    !matches!(event.kind, EventKind::Access(_))
        && (event.need_rescan()
            || event.paths.iter().any(|path| {
                path.file_name()
                    .is_some_and(|changed| changed.eq_ignore_ascii_case(name))
            }))
}

fn watch(path: &Path, changed: impl Fn() + Send + 'static) -> Result<RecommendedWatcher, String> {
    let folder = path.parent().ok_or("Invalid todo save folder.")?;
    let name = path
        .file_name()
        .ok_or("Invalid todo filename.")?
        .to_os_string();
    let mut watcher = notify::recommended_watcher(move |result: notify::Result<Event>| {
        // An error can mean missed events, so it is worth a read too.
        if result.map_or(true, |event| concerns(&event, &name)) {
            changed();
        }
    })
    .map_err(|error| error.to_string())?;
    watcher
        .watch(folder, RecursiveMode::NonRecursive)
        .map_err(|error| error.to_string())?;
    Ok(watcher)
}

/// Starts watching one day's file and returns the id that its change events carry.
#[tauri::command]
pub async fn watch_todo_markdown(
    app: tauri::AppHandle,
    directory: String,
    date: String,
) -> Result<u32, String> {
    let path = super::todo_sync::daily_path(&directory, &date)?;
    let id = NEXT_ID.fetch_add(1, Ordering::Relaxed);
    tauri::async_runtime::spawn_blocking(move || {
        let watcher = watch(&path, move || {
            let _ = app.emit(CHANGED_EVENT, id);
        })?;
        WATCHERS
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .get_or_insert_with(HashMap::new)
            .insert(id, watcher);
        Ok(id)
    })
    .await
    .map_err(|error| error.to_string())?
}

#[tauri::command]
pub async fn unwatch_todo_markdown(id: u32) {
    let removed = WATCHERS
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .as_mut()
        .and_then(|watchers| watchers.remove(&id));
    // Dropped outside the lock: stopping a watcher waits for its thread.
    drop(removed);
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{fs, sync::mpsc, time::Duration};

    #[test]
    fn reports_changes_to_the_watched_day_only() {
        let folder = std::env::temp_dir().join(format!("skerry-watch-{}", std::process::id()));
        fs::create_dir_all(&folder).expect("test folder");
        let (sender, receiver) = mpsc::channel();
        let watcher = watch(&folder.join("2026-12-27.md"), move || {
            let _ = sender.send(());
        })
        .expect("watcher");

        fs::write(folder.join("other.md"), "x").expect("other file");
        assert!(receiver.recv_timeout(Duration::from_millis(500)).is_err());

        fs::write(folder.join("2026-12-27.md"), "- [ ] a").expect("day file");
        assert!(receiver.recv_timeout(Duration::from_secs(5)).is_ok());

        drop(watcher);
        let _ = fs::remove_dir_all(&folder);
    }
}
