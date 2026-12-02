use serde::Serialize;
use std::{cmp::Ordering, path::Path};
use super::session;
use crate::win32::{audio::{AudioDevices, OutputRole}, process};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct MediaDiagnostics {
    players: Vec<PlayerDiagnostic>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
struct PlayerDiagnostic {
    source_app_id: String,
    label: String,
    has_session: bool,
    has_timeline: bool,
    has_plugin_track_id: bool,
    exe_path: Option<String>,
    directory: Option<String>,
    version: Option<String>,
    status: &'static str,
    netease_plugin_state: Option<&'static str>,
}

pub(super) fn get() -> Result<MediaDiagnostics, String> {
    session::on_media_thread(|| {
        let manager = session::request_manager()?;
        let sessions = manager.GetSessions().map_err(|error| error.to_string())?;
        let mut players = Vec::new();
        for index in 0..sessions.Size().map_err(|error| error.to_string())? {
            let item = sessions.GetAt(index).map_err(|error| error.to_string())?;
            let Some(id) = session::session_id(&item) else { continue; };
            // Tabs of one browser share an id and a row.
            if players.iter().any(|player: &PlayerDiagnostic| player.source_app_id == id) { continue; }
            let timeline = session::timeline_sample(&item).is_some_and(|sample| sample.has_timeline(session::current_unix_millis()));
            players.push(PlayerDiagnostic {
                label: id.clone(),
                status: if timeline { "ok" } else { "noTimeline" },
                netease_plugin_state: None,
                directory: None,
                source_app_id: id,
                has_session: true,
                has_timeline: timeline,
                has_plugin_track_id: false,
                exe_path: None,
                version: None,
            });
        }
        Ok(MediaDiagnostics { players })
    })
}

/// A program's stream on the default output, for finding out which programs Windows hears.
#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct AudioSessionDiagnostic {
    process_id: u32,
    process_name: Option<String>,
    system_sounds: bool,
    active: bool,
    peak: f32,
}

/// Every audio session on the default output, running ones first and the loudest first among them.
pub(super) fn audio_sessions() -> Result<Vec<AudioSessionDiagnostic>, String> {
    session::on_media_thread(|| {
        let devices = AudioDevices::open()
            .map_err(|error| session::media_error("Failed to open the Windows audio device manager", error))?;
        let output = devices
            .default_output(OutputRole::Multimedia)
            .map_err(|error| session::media_error("Failed to open the default audio output", error))?;
        let found = output
            .sessions()
            .map_err(|error| session::media_error("Failed to list the audio sessions", error))?;
        let mut sessions: Vec<AudioSessionDiagnostic> = found
            .into_iter()
            .map(|found| AudioSessionDiagnostic {
                process_name: process::image_path(found.process_id).and_then(|path| {
                    Path::new(&path).file_stem().map(|name| name.to_string_lossy().into_owned())
                }),
                process_id: found.process_id,
                system_sounds: found.system_sounds,
                active: found.active,
                peak: found.peak,
            })
            .collect();
        sessions.sort_by(|a, b| {
            b.active.cmp(&a.active).then(b.peak.partial_cmp(&a.peak).unwrap_or(Ordering::Equal))
        });
        Ok(sessions)
    })
}
