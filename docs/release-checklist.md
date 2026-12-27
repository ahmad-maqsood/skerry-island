# Release checklist: clean install and upgrade

New and existing installs can get different defaults, so check both before publishing a release.
Build the installer first with an unticked (trial) run of the **Release** workflow
(see [updater.md](updater.md#building-or-publishing-a-release)), and check `SHA256SUMS.txt`.

## Signed releases

Only when code signing is on (`SIGNPATH_ORGANIZATION_ID` is set).

- [ ] Both installers show a valid signature under **Properties → Digital Signatures**.
- [ ] An installed earlier release updates to the signed one.

## Clean install

Use a PC, virtual machine, Windows account or Windows Sandbox that has never run Skerry. An
install counts as new only when no settings and no todos are saved.

- [ ] The installer finishes and the island appears in the default pill design.
- [ ] A welcome todo and a welcome note on the file shelf are there.
- [ ] The collapsed island shows the pixel cat, with **Show time on the island** off.
- [ ] The open island shows the time beside the settings button (**Show time in the open island** on).
- [ ] Restart Skerry: the same settings are still there.

## Upgrade

Install the latest published release first.

Before upgrading:

- [ ] Change a few settings (design, collapsed time or pet, 12/24-hour format), add a todo and put a file on the shelf.
- [ ] Export a backup (Settings → General, Backup & transfer).

Install the new build over it, then:

- [ ] The changed settings, todo and shelf item are unchanged.
- [ ] No welcome todo or welcome note is added.
- [ ] Settings that are new in this release have the intended value for existing users. For **Show time in the open island**, that is on.
- [ ] Switch off a new setting, restart Skerry: it stays off.

## Backup import

- [ ] On the clean install, import the backup exported above: settings and todos match.
- [ ] If the release notes or the import message ask for keys or accounts to be entered again, that works.

## Limits

A trial build has no `latest.json`, so this checklist does not cover the in-app update download.
After publishing, confirm that an installed earlier release finds, installs and restarts into the new version.
