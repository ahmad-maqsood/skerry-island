# Calendar plugin guide

See your upcoming events on the island and get reminded before they start. The plugin only reads your calendar.

## What it shows

Open the island's **Plugins** tab (the puzzle piece). It appears while at least one plugin is enabled. With two or more enabled, a list at the top shows one plugin at a time.

- **Calendar activity:** up to 8 events that are running or start within the next 7 days. The list puts the latest start first, so the soonest event is at the bottom.
- **Reminders:** a notification when an event is due, which stays until the event ends or you clear it.

Click an event or reminder to open that day in Google Calendar.

## Setup

### 1. Copy your calendar's address

1. Open [Google Calendar](https://calendar.google.com) on a computer.
2. Open **Settings**, then select your calendar under **Settings for my calendars**.
3. Under **Integrate calendar**, copy **Secret address in iCal format**.

> **Treat this address like a password.** Anyone who has it can read the calendar. If it leaks, select **Reset** next to it in Google Calendar and save the new one.

Work or school accounts may hide the secret address. Another service's `https://` or `webcal://` iCal address also works for reading.

### 2. Add it to Skerry

1. Open Skerry **Settings**, then **Plugins**.
2. If Calendar is under **Available**, select **Install**.
3. Turn on **Enable**.
4. Paste the address into **Calendar address** and select **Save**. The box empties after saving. This is expected.

The plugin reads one calendar.

## Settings

| Setting | What it does | Default |
| --- | --- | --- |
| Calendar address | The calendar to read. Nothing is shown without it. | Empty |
| Remind me | How long before a timed event the reminder appears. | 10 minutes before |
| Notify on all-day events | Reminds you from 9:00 on the day. | On |
| Check for changes | How often the calendar is downloaded: 5 or 15 minutes, or an hour. | Every 5 minutes |

**Add event** opens Google Calendar's new event page in your browser. Save the event there; it appears on the island after a later download. **Refresh now** downloads without waiting.

Skerry adds **Pop up on new notifications** to every plugin that sends notifications (on by default).

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Nothing appears | The plugin is enabled, the address is saved, and there is an event in the next 7 days. |
| A new event is missing | Select **Refresh now**. Google can take a while to update the iCal address, which the plugin cannot speed up. |
| Times are wrong | Events with a time zone name the plugin does not know are read in your computer's time zone. |
| Add event does nothing | Update Skerry. Older versions do not open links from this settings button. |

## Privacy

Plugins run as programs with your Windows account's access. The permissions shown in Settings are not enforced limits. What follows describes what this plugin's code does.

- The calendar address is stored in Windows Credential Manager.
- The plugin downloads only that address, over HTTPS, following up to 3 redirects. Clicking an item opens `calendar.google.com` in your browser.
- Events are kept in memory only and are not written to disk.
