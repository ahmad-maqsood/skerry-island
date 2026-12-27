//! Windows' Do not disturb. Windows has no public API for it: this is the shell's own
//! QuietHoursSettings COM service, the one behind the switch in the notification centre. Microsoft
//! does not document it (worked out by others, e.g. github.com/HalZheng/WinDndToggle), so a later
//! Windows may remove it; every failure is returned to the caller.

use windows::core::{GUID, HRESULT, PCWSTR, PWSTR};
use windows::Win32::System::Com::{CoCreateInstance, CoTaskMemFree, CLSCTX_LOCAL_SERVER};
use windows_core::{IUnknown, IUnknown_Vtbl};

const QUIET_HOURS_SETTINGS: GUID = GUID::from_u128(0xf53321fa_34f8_4b7f_b9a3_361877cb94cf);

#[windows_core::interface("6bff4732-81ec-4ffb-ae67-b6c1bc29631f")]
unsafe trait IQuietHoursSettings: IUnknown {
    /// The profile in effect, in memory the caller frees with `CoTaskMemFree`.
    unsafe fn get_user_selected_profile(&self, profile: *mut PWSTR) -> HRESULT;
    unsafe fn put_user_selected_profile(&self, profile: PCWSTR) -> HRESULT;
}

/// The service, on a thread where COM is already initialized.
fn service() -> windows::core::Result<IQuietHoursSettings> {
    // SAFETY: the class id outlives the call and no outer object is passed.
    unsafe { CoCreateInstance(&QUIET_HOURS_SETTINGS, None, CLSCTX_LOCAL_SERVER) }
}

/// The name of the notification profile in effect.
pub(crate) fn selected_profile() -> windows::core::Result<String> {
    let service = service()?;
    let mut profile = PWSTR::null();
    // SAFETY: `profile` is a valid place for the service to write one pointer to.
    unsafe { service.get_user_selected_profile(&mut profile) }.ok()?;
    if profile.is_null() {
        return Ok(String::new());
    }
    // SAFETY: on success the service returned a NUL-terminated UTF-16 string.
    let name = String::from_utf16_lossy(unsafe { profile.as_wide() });
    // SAFETY: the string was allocated with CoTaskMemAlloc and is not used after this.
    unsafe { CoTaskMemFree(Some(profile.0.cast_const().cast())) };
    Ok(name)
}

pub(crate) fn select_profile(name: &str) -> windows::core::Result<()> {
    let service = service()?;
    let wide: Vec<u16> = name.encode_utf16().chain([0]).collect();
    // SAFETY: `wide` is NUL-terminated and outlives the call.
    unsafe { service.put_user_selected_profile(PCWSTR(wide.as_ptr())) }.ok()
}
