//! Default audio endpoints: the output's master volume and peak meter, the programs' audio
//! sessions on it, and the microphones' mute.
//!
//! Callers must run on a thread that has entered a COM apartment (see
//! [`super::com::ComApartment`]).

use windows::{
    core::{Interface, Result},
    Win32::{
        Foundation::ERROR_NOT_FOUND,
        Media::Audio::{
            eCapture, eCommunications, eConsole, eMultimedia, eRender, AudioSessionStateActive,
            ERole, Endpoints::{IAudioEndpointVolume, IAudioMeterInformation},
            IAudioSessionControl2, IAudioSessionManager2, IMMDevice, IMMDeviceEnumerator,
            MMDeviceEnumerator,
        },
        System::Com::{CoCreateInstance, CLSCTX_ALL},
    },
};

/// Which default output device to open; Windows can assign a different device to
/// each role. Only the multimedia one is read: music plays there.
#[derive(Debug, Clone, Copy)]
pub(crate) enum OutputRole {
    Multimedia,
}

impl OutputRole {
    fn erole(self) -> ERole {
        match self {
            Self::Multimedia => eMultimedia,
        }
    }
}

pub(crate) struct AudioDevices(IMMDeviceEnumerator);

impl AudioDevices {
    pub(crate) fn open() -> Result<Self> {
        // SAFETY: MMDeviceEnumerator is a valid class id, there is no outer
        // object, and the returned interface is reference counted by the wrapper.
        unsafe { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) }.map(Self)
    }

    /// Default render (output) device for `role`.
    pub(crate) fn default_output(&self, role: OutputRole) -> Result<AudioOutput> {
        // SAFETY: `self.0` is a live enumerator; both arguments are plain enums.
        unsafe { self.0.GetDefaultAudioEndpoint(eRender, role.erole()) }.map(AudioOutput)
    }

    /// The mute switches of the default microphones: the everyday one and the one calls use,
    /// which may be the same device. Empty on a PC without a microphone.
    pub(crate) fn default_microphones(&self) -> Result<Vec<OutputVolume>> {
        let mut microphones = Vec::new();
        for role in [eConsole, eCommunications] {
            // SAFETY: `self.0` is a live enumerator; both arguments are plain enums.
            match unsafe { self.0.GetDefaultAudioEndpoint(eCapture, role) } {
                Ok(device) => microphones.push(AudioOutput(device).volume()?),
                Err(error) if error.code() == ERROR_NOT_FOUND.to_hresult() => {}
                Err(error) => return Err(error),
            }
        }
        Ok(microphones)
    }
}

pub(crate) struct AudioOutput(IMMDevice);

impl AudioOutput {
    pub(crate) fn volume(&self) -> Result<OutputVolume> {
        // SAFETY: `self.0` is a live device; no activation parameters are passed
        // and the typed Activate returns an owned interface.
        unsafe { self.0.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None) }.map(OutputVolume)
    }

    pub(crate) fn peak_meter(&self) -> Result<PeakMeter> {
        // SAFETY: as in `volume`.
        unsafe { self.0.Activate::<IAudioMeterInformation>(CLSCTX_ALL, None) }.map(PeakMeter)
    }
}

/// One program's audio stream on an output, as Windows' volume mixer lists it. A browser can
/// own several, or one for all its tabs; what it does depends on how the browser plays sound.
pub(crate) struct AudioSession {
    /// The process playing it; 0 when Windows does not tell.
    pub(crate) process_id: u32,
    /// Whether the stream is running now (not paused, stopped or expired).
    pub(crate) active: bool,
    /// Windows' own notification sounds rather than a program.
    pub(crate) system_sounds: bool,
    /// The stream's output peak in 0.0..=1.0.
    pub(crate) peak: f32,
}

impl AudioOutput {
    /// Every audio session open on this output.
    pub(crate) fn sessions(&self) -> Result<Vec<AudioSession>> {
        // SAFETY: as in `volume`.
        let manager = unsafe { self.0.Activate::<IAudioSessionManager2>(CLSCTX_ALL, None) }?;
        // SAFETY: `manager` is a live session manager; the call takes no arguments.
        let list = unsafe { manager.GetSessionEnumerator() }?;
        // SAFETY: `list` is a live enumerator; the call takes no arguments.
        let count = unsafe { list.GetCount() }?;
        let mut sessions = Vec::new();
        for index in 0..count {
            // SAFETY: `index` is below the count just read.
            let Ok(control) = (unsafe { list.GetSession(index) }) else { continue };
            let Ok(details) = control.cast::<IAudioSessionControl2>() else { continue };
            // SAFETY: `details` is a live session interface; the call takes no pointers.
            let process_id = unsafe { details.GetProcessId() }.unwrap_or(0);
            // SAFETY: as above; S_OK means this is the system sounds session.
            let system_sounds = unsafe { details.IsSystemSoundsSession() }.0 == 0;
            // SAFETY: `control` is a live session interface; the call takes no pointers.
            let active = unsafe { control.GetState() }.is_ok_and(|state| state == AudioSessionStateActive);
            let meter = control.cast::<IAudioMeterInformation>();
            // SAFETY: the meter is a live interface; the call takes no pointers.
            let peak = meter.and_then(|meter| unsafe { meter.GetPeakValue() }).unwrap_or(0.0);
            sessions.push(AudioSession { process_id, active, system_sounds, peak });
        }
        Ok(sessions)
    }
}

/// The volume interface of one endpoint, an output or a microphone.
pub(crate) struct OutputVolume(IAudioEndpointVolume);

impl OutputVolume {
    /// Master volume as a scalar in 0.0..=1.0.
    pub(crate) fn level(&self) -> Result<f32> {
        // SAFETY: `self.0` is a live endpoint volume interface; the call takes no
        // pointers.
        unsafe { self.0.GetMasterVolumeLevelScalar() }
    }

    /// Whether the output is muted.
    pub(crate) fn muted(&self) -> Result<bool> {
        // SAFETY: `self.0` is a live endpoint volume interface; the call takes no
        // pointers.
        unsafe { self.0.GetMute() }.map(|muted| muted.as_bool())
    }

    /// Mutes or unmutes the output. The volume level is left as it is.
    pub(crate) fn set_muted(&self, muted: bool) -> Result<()> {
        // SAFETY: `self.0` is a live endpoint volume interface; a null event
        // context GUID is documented as allowed.
        unsafe { self.0.SetMute(muted, std::ptr::null()) }
    }

    /// Sets the master volume scalar. Windows rejects values outside 0.0..=1.0.
    pub(crate) fn set_level(&self, level: f32) -> Result<()> {
        // SAFETY: `self.0` is a live endpoint volume interface; a null event
        // context GUID is documented as allowed.
        unsafe { self.0.SetMasterVolumeLevelScalar(level, std::ptr::null()) }
    }
}

pub(crate) struct PeakMeter(IAudioMeterInformation);

impl PeakMeter {
    /// Current output peak in 0.0..=1.0.
    pub(crate) fn peak(&self) -> Result<f32> {
        // SAFETY: `self.0` is a live meter interface; the call takes no pointers.
        unsafe { self.0.GetPeakValue() }
    }
}
