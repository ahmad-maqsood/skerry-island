# Controls

The Controls tab (2026-11-30, user request) is laid out like an iPhone's control centre. It replaces the volume and brightness sliders that sat at the top of the System page.

- **Sliders**: two tall rounded bars, brightness (only on a laptop's built-in screen, never below 5%) then volume. Drag or click anywhere, or use the arrow keys, Page Up / Down, Home and End. The fill rises with a flat top edge; the icon and the percentage are drawn twice, light on the track and dark on the fill, so they change colour where the fill passes. Brightness is tinted warm.
- **Tiles**: Wi-Fi and Bluetooth (switch the radios through the Windows radio API; a PC without one hides the tile), Mobile hotspot (shares the PC's internet connection through the Windows tethering API; without a connection to share, the tile opens Windows' hotspot page), Night light (opens its Windows Settings page), Mute (the system mute, volume level kept) and Battery saver (shows the battery percentage; on battery power it switches Battery Saver by moving the percentage at which Windows turns it on to 100, then putting the earlier one back; plugged in, it opens Windows' power page; hidden on a desktop PC). A tile that is on takes its colour (blue, amber, purple, green).
- **Power mode**: Battery / Balanced / Performance, Windows' power mode slider (an overlay on the power plan). Hidden where Windows has no such setting.
- A switch shows its new state at once; if Windows refuses it, it goes back and the reason shows under the grid for five seconds. The switches are read again every 2.5 seconds while the tab is open.
- A volume or brightness pop-up opens this tab when clicked.
- Settings: General -> Island tabs -> Controls, and Settings -> Controls (the module switch and one switch per tile). The sliders always show where the PC has them. The tab is the last page dot by default and can be dragged like the others.
- Code: `features/quick-controls/` (UI and state), `device_status/radios.rs`, `device_status/hotspot.rs`, `device_status/battery_saver.rs`, `device_status/power_mode.rs` over `win32/power.rs`, mute in `media_control/` over `win32/audio.rs`.
