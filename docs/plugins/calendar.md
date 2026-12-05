# Calendar plugin guide

See your upcoming events on the island and get reminded before they start. The plugin only reads your calendar, and it can read up to three calendars at once.

## What it shows

Open the island's **Plugins** tab (the puzzle piece). It appears while at least one plugin is enabled. With two or more enabled, a list at the top shows one plugin at a time.

- **Calendar activity:** up to 8 events that are running or start within the next 7 days, soonest first.
- **Reminders:** a notification when an event is due, which stays until the event ends or starts, or you clear it.
- **Event start:** when a timed event starts, the collapsed island slides out and stays out until you select **Mark as seen**. Selecting the text opens the Plugins tab. Several waiting events show one at a time, oldest first. An unseen event stops asking when it ends, or 12 hours after it started if that is later.

Click an event or reminder to open that day in Google Calendar.

## Setup

### 1. Copy your calendar's address

1. Open [Google Calendar](https://calendar.google.com) on a computer.
2. Open **Settings**, then select your calendar under **Settings for my calendars**.
3. Under **Integrate calendar**, copy **Secret address in iCal format**.

> **Treat this address like a password.** Anyone who has it can read the calendar. If it leaks, select **Reset** next to it in Google Calendar and save the new one.

Work or school accounts may hide the secret address. Another service's `https://` or `webcal://` iCal address also works for reading.

Every calendar has its own address. To show more than one calendar, copy each one's address the same way (see [Using more than one calendar](#using-more-than-one-calendar)).

### 2. Add it to Skerry

You need Skerry 2.0.4 or newer. Reading more than one calendar needs Calendar plugin 0.2.0 or newer; update it under **Settings**, then **Plugins**.

1. Open Skerry **Settings**, then **Plugins**.
2. If Calendar is under **Available**, select **Install**.
3. Turn on **Enable**.
4. Paste the address into **Calendar address** and select **Save**. The box empties after saving. This is expected.

Paste a second or third calendar's address into **Second calendar address** or **Third calendar address** the same way.

### 3. Check that it works

1. Select **Add event** and create an event in the calendar you copied, starting about 15 minutes from now.
2. Select **Refresh now**. Google can be slow to update the address, so the event may take longer to appear.
3. Open the island's **Plugins** tab. The event is listed under **Calendar activity**.
4. At the reminder time a pop-up appears. At the start time the island stays out until you select **Mark as seen**.
5. If your PC was off at the reminder time, the reminder still pops up when you log in, as long as the event has not started yet. An event that already started is held out as described above. An all-day event reminds you whenever you log in during its day.

## Settings

| Setting | What it does | Default |
| --- | --- | --- |
| Calendar address | The calendar to read. Nothing is shown without at least one address. | Empty |
| Second calendar address | A second calendar to read together with the first. Optional. | Empty |
| Third calendar address | A third calendar. Optional. | Empty |
| Keep the island out when an event starts | Holds the island out until you mark the event as seen. When off, you only get the reminder. | On |
| Remind me | How long before a timed event the reminder appears. | 10 minutes before |
| Notify on all-day events | Reminds you from 9:00 on the day. | On |
| Check for changes | How often the calendar is downloaded: 5 or 15 minutes, or an hour. | Every 5 minutes |

**Add event** opens Google Calendar's new event page in your browser. Save the event there; it appears on the island after a later download. **Refresh now** downloads without waiting.

Skerry adds **Pop up on new notifications** to every plugin that sends notifications (on by default). Switching it off also stops the island being held out. During Game mode the island shows nothing unless Game mode allows notifications, and even then clicks pass through, so mark the event afterwards.

## Using more than one calendar

The plugin merges up to three calendars into one list, so events from all of them appear together under **Calendar activity** and get the same reminders. Each calendar is downloaded on its own, so one that cannot be reached does not hide the others: the plugin keeps showing what it last read from it. An address that is saved twice is read once, and an event that appears in two calendars is shown once.

A good use is a separate calendar of your own for birthdays: create a calendar called "Birthdays" in Google Calendar, add each birthday to it as an all-day event that repeats every year, and put its secret address in **Second calendar address**.

## What does not show

The plugin reads the events in the calendar address, and nothing else.

- **Google Tasks:** tasks you add in Google Calendar are stored in Google Tasks, which the calendar address does not include, so they never appear. To get a reminder, add it as an **Event** instead.
- **Google's automatic Birthdays calendar** (the one filled from your contacts): as far as we know it has no iCal address, so it cannot be added. Add birthdays as yearly all-day events instead, as above.
- **Birthday-type events:** an event you create with the **Birthday** event type is kept in that automatic calendar, not in yours.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Nothing appears | The plugin is enabled, the address is saved, and there is an event in the next 7 days. |
| A new event is missing | Select **Refresh now**. Google can take a while to update the iCal address, which the plugin cannot speed up. |
| Tasks or birthdays are missing | See [What does not show](#what-does-not-show). Only events in the calendar address are read. |
| One of several calendars is missing | Check that calendar's address. The plugin's log says "Calendar 2 could not be read" (the number is its position: first, second or third). The other calendars keep working. |
| Times are wrong | Events with a time zone name the plugin does not know are read in your computer's time zone. |
| The island does not stay out | **Keep the island out when an event starts** and **Pop up on new notifications** are on. All-day events never hold the island. |
| Add event does nothing | Update Skerry. Older versions do not open links from this settings button. |

## Privacy

Plugins run as programs with your Windows account's access. The permissions shown in Settings are not enforced limits. What follows describes what this plugin's code does.

- The calendar addresses are stored in Windows Credential Manager.
- The plugin downloads only the addresses you saved, over HTTPS, following up to 3 redirects. Clicking an item opens `calendar.google.com` in your browser.
- Events are kept in memory only and are not written to disk.
