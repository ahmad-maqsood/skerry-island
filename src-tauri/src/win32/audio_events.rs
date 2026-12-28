//! Windows' own notices about the default output: its volume moving, and another device
//! becoming the default.
//!
//! Callers must run on a thread that has entered a COM apartment (see
//! [`super::com::ComApartment`]). The callbacks arrive on Windows' audio threads, so they only
//! hand a message over; nothing is called back into the audio API from inside one.

use std::sync::mpsc::Sender;

use windows::{
    core::{implement, Result, PCWSTR},
    Win32::{
        Foundation::PROPERTYKEY,
        Media::Audio::{
            eMultimedia, eRender, EDataFlow, ERole,
            Endpoints::{IAudioEndpointVolume, IAudioEndpointVolumeCallback, IAudioEndpointVolumeCallback_Impl},
            IMMDeviceEnumerator, IMMNotificationClient, IMMNotificationClient_Impl, MMDeviceEnumerator,
            AUDIO_VOLUME_NOTIFICATION_DATA, DEVICE_STATE,
        },
        System::Com::{CoCreateInstance, CLSCTX_ALL},
    },
};

/// What Windows reported.
pub(crate) enum AudioEvent {
    /// The default output's master volume, 0.0 to 1.0 (also sent when only mute changed).
    Volume(f32),
    /// Another device (or none) is the default output now.
    DefaultOutput,
}

#[implement(IAudioEndpointVolumeCallback)]
struct VolumeNotice(Sender<AudioEvent>);

impl IAudioEndpointVolumeCallback_Impl for VolumeNotice_Impl {
    fn OnNotify(&self, data: *mut AUDIO_VOLUME_NOTIFICATION_DATA) -> Result<()> {
        // SAFETY: Windows passes a pointer that is valid for the length of this call; `as_ref`
        // covers a null one.
        if let Some(data) = unsafe { data.as_ref() } {
            let _ = self.0.send(AudioEvent::Volume(data.fMasterVolume));
        }
        Ok(())
    }
}

#[implement(IMMNotificationClient)]
struct DeviceNotice(Sender<AudioEvent>);

impl IMMNotificationClient_Impl for DeviceNotice_Impl {
    fn OnDefaultDeviceChanged(&self, flow: EDataFlow, role: ERole, _: &PCWSTR) -> Result<()> {
        if flow == eRender && role == eMultimedia {
            let _ = self.0.send(AudioEvent::DefaultOutput);
        }
        Ok(())
    }

    fn OnDeviceStateChanged(&self, _: &PCWSTR, _: DEVICE_STATE) -> Result<()> {
        Ok(())
    }

    fn OnDeviceAdded(&self, _: &PCWSTR) -> Result<()> {
        Ok(())
    }

    fn OnDeviceRemoved(&self, _: &PCWSTR) -> Result<()> {
        Ok(())
    }

    fn OnPropertyValueChanged(&self, _: &PCWSTR, _: &PROPERTYKEY) -> Result<()> {
        Ok(())
    }
}

/// Listens for both kinds of notice until dropped.
pub(crate) struct OutputListener {
    enumerator: IMMDeviceEnumerator,
    devices: IMMNotificationClient,
    notice: IAudioEndpointVolumeCallback,
    volume: Option<IAudioEndpointVolume>,
}

impl OutputListener {
    pub(crate) fn start(events: Sender<AudioEvent>) -> Result<Self> {
        // SAFETY: MMDeviceEnumerator is a valid class id, there is no outer object, and the
        // returned interface is reference counted by the wrapper.
        let enumerator: IMMDeviceEnumerator = unsafe { CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL) }?;
        let devices: IMMNotificationClient = DeviceNotice(events.clone()).into();
        // SAFETY: both interfaces are live; `Drop` unregisters the client.
        unsafe { enumerator.RegisterEndpointNotificationCallback(&devices) }?;
        let notice = VolumeNotice(events).into();
        Ok(Self { enumerator, devices, notice, volume: None })
    }

    /// Moves the volume notice to the output that is the default now and returns its level.
    /// `Ok(None)` when there is no output at all.
    pub(crate) fn follow_default(&mut self) -> Result<Option<f32>> {
        self.leave();
        // SAFETY: the enumerator is live; both arguments are plain enums.
        let Ok(device) = (unsafe { self.enumerator.GetDefaultAudioEndpoint(eRender, eMultimedia) }) else {
            return Ok(None);
        };
        // SAFETY: `device` is live; no activation parameters are passed.
        let volume = unsafe { device.Activate::<IAudioEndpointVolume>(CLSCTX_ALL, None) }?;
        // SAFETY: both interfaces are live; `leave` unregisters the callback.
        unsafe { volume.RegisterControlChangeNotify(&self.notice) }?;
        // SAFETY: `volume` is live; the call takes no pointers.
        let level = unsafe { volume.GetMasterVolumeLevelScalar() }?;
        self.volume = Some(volume);
        Ok(Some(level))
    }

    fn leave(&mut self) {
        if let Some(volume) = self.volume.take() {
            // SAFETY: registered on this same interface in `follow_default`. A device that is
            // gone answers with an error, which changes nothing here.
            let _ = unsafe { volume.UnregisterControlChangeNotify(&self.notice) };
        }
    }
}

impl Drop for OutputListener {
    fn drop(&mut self) {
        self.leave();
        // SAFETY: registered on this same enumerator in `start`.
        let _ = unsafe { self.enumerator.UnregisterEndpointNotificationCallback(&self.devices) };
    }
}
