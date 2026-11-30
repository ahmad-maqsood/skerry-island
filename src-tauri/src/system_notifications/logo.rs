//! Application logo extraction and cache.
//!
//! Tries WinRT `AppInfo.DisplayInfo().GetLogo(...)` first (Store apps), then the icon the Start menu
//! shows for the app's AppUserModelID (desktop apps such as Firefox and Chrome, whose notifications
//! carry an id of their own and no file path), and last the executable's own icon when the id is a path.

use std::{
    collections::HashMap,
    io::Cursor,
    sync::{Mutex, PoisonError},
    time::{Duration, Instant},
};
use base64::{engine::general_purpose::STANDARD, Engine as _};
use image::{ImageFormat, RgbaImage};
use windows::{
    ApplicationModel::AppInfo,
    Foundation::Size,
    Storage::Streams::DataReader,
};

use crate::win32::icon::IconPixels;

/// A logo found, or the time a search found nothing: a miss is tried again after `RETRY_MISSES`,
/// since an app can be installed or finish registering after its first notification.
type CachedLogo = (Option<String>, Instant);

static LOGO_CACHE: Mutex<Option<HashMap<String, CachedLogo>>> = Mutex::new(None);
const MAX_CACHED_LOGOS: usize = 128;
const RETRY_MISSES: Duration = Duration::from_secs(60);

pub fn get_or_extract_app_logo(app: &AppInfo, app_id: &str) -> Option<String> {
    let key = app_id.to_lowercase();
    if let Some((logo, found_at)) = LOGO_CACHE
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .as_ref()
        .and_then(|cache| cache.get(&key))
    {
        if logo.is_some() || found_at.elapsed() < RETRY_MISSES {
            return logo.clone();
        }
    }

    let logo = extract_app_logo(app, app_id);
    let mut guard = LOGO_CACHE.lock().unwrap_or_else(PoisonError::into_inner);
    let cache = guard.get_or_insert_with(HashMap::new);
    if cache.len() >= MAX_CACHED_LOGOS {
        cache.clear();
    }
    cache.insert(key, (logo.clone(), Instant::now()));
    logo
}

/// A PNG data URL for RGBA pixels; `None` for a picture with nothing visible in it.
fn png_data_url(image: RgbaImage) -> Option<String> {
    if image.pixels().all(|pixel| pixel[3] == 0) {
        return None;
    }
    let mut png = Cursor::new(Vec::new());
    image.write_to(&mut png, ImageFormat::Png).ok()?;
    Some(format!("data:image/png;base64,{}", STANDARD.encode(png.into_inner())))
}

fn pixels_data_url(pixels: IconPixels) -> Option<String> {
    png_data_url(RgbaImage::from_raw(pixels.width, pixels.height, pixels.rgba)?)
}

/// Whether an app id is a file path (an executable) rather than an AppUserModelID.
fn is_path_like(app_id: &str) -> bool {
    app_id.contains(['\\', '/']) || app_id.to_ascii_lowercase().ends_with(".exe")
}

fn extract_app_logo(app: &AppInfo, app_id: &str) -> Option<String> {
    winrt_logo(app)
        .or_else(|| crate::win32::icon::app_icon(app_id).and_then(pixels_data_url))
        .or_else(|| {
            if !is_path_like(app_id) {
                return None;
            }
            crate::win32::icon::shell_icon(app_id, crate::win32::icon::ShellIconSource::Item)
                .or_else(|| crate::win32::icon::exe_icon(app_id))
                .and_then(pixels_data_url)
        })
}

/// The logo Windows keeps for a packaged app; desktop apps have none here, or a blank one.
fn winrt_logo(app: &AppInfo) -> Option<String> {
    let display_info = app.DisplayInfo().ok()?;
    let stream_ref = display_info.GetLogo(Size { Width: 32.0, Height: 32.0 }).ok()?;
    let stream = pollster::block_on(stream_ref.OpenReadAsync().ok()?).ok()?;
    let size = stream.Size().ok()?;
    if size == 0 || size > 2 * 1024 * 1024 {
        return None;
    }
    let reader = DataReader::CreateDataReader(&stream).ok()?;
    pollster::block_on(reader.LoadAsync(size as u32).ok()?).ok()?;
    let mut buffer = vec![0u8; size as usize];
    reader.ReadBytes(&mut buffer).ok()?;
    let image = image::load_from_memory(&buffer).ok()?;
    let image = if image.width() > 48 || image.height() > 48 {
        image.resize(32, 32, image::imageops::FilterType::Lanczos3)
    } else {
        image
    };
    png_data_url(image.to_rgba8())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn paths_are_told_from_app_user_model_ids() {
        assert!(is_path_like(r"C:\Program Files\Mozilla Firefox\firefox.exe"));
        assert!(is_path_like("firefox.exe"));
        assert!(!is_path_like("308046B0AF4A39CB"));
        assert!(!is_path_like("Microsoft.WindowsCalculator_8wekyb3d8bbwe!App"));
    }

    #[test]
    fn a_picture_with_nothing_visible_gives_no_logo() {
        assert!(png_data_url(RgbaImage::new(4, 4)).is_none());
        let visible = RgbaImage::from_pixel(4, 4, image::Rgba([255, 0, 0, 255]));
        assert!(png_data_url(visible).is_some_and(|url| url.starts_with("data:image/png;base64,")));
    }
}
