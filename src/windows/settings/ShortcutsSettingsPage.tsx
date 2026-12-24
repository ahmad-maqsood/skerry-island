import { SettingsGroup } from "../../components/settings/SettingsGroup";
import type { IslandSettings } from "../../features/appearance/types";
import { ClipboardShortcutRows } from "../../features/clipboard/ClipboardShortcutRows";
import { useClipboardSettings } from "../../features/clipboard/useClipboardSettings";
import { HideShortcutRows } from "../../features/hide-shortcut/HideShortcutRows";
import { useHideShortcut } from "../../features/hide-shortcut/useHideShortcut";
import { MusicShortcutRows } from "../../features/media/MusicShortcutRows";
import { useMusicShortcuts } from "../../features/media/useMusicShortcuts";
import { TranslationShortcutRows } from "../../features/translation/TranslationShortcutRows";
import { useTranslationSettings } from "../../features/translation/useTranslationSettings";
import { useTranslation } from "../../i18n";
import { findShortcutOwner } from "./shortcutConflicts";
import { useSettingsShortcutOwners } from "./useSettingsShortcutOwners";

/**
 * Settings → Shortcuts: every global shortcut in one place, the island's own first. A feature's
 * group shows while the feature is on, as its keys are only registered then.
 */
export function ShortcutsSettingsPage({ settings }: { settings: IslandSettings }) {
  const t = useTranslation();
  const text = t.settings.shortcuts;
  const [minimize, updateMinimize] = useHideShortcut();
  const [visibility, updateVisibility] = useHideShortcut("visibility");
  const [clipboard, updateClipboard] = useClipboardSettings();
  const [translation, updateTranslation] = useTranslationSettings();
  const [music, updateMusic] = useMusicShortcuts();
  const owners = useSettingsShortcutOwners(settings, clipboard, translation, music);
  const takenBy = (self: string) => (shortcut: string) => findShortcutOwner(shortcut, owners, self);

  return (
    <>
      <SettingsGroup title={text.visibility.title} footer={text.visibility.footer}>
        <HideShortcutRows kind="visibility" settings={visibility} onChange={updateVisibility} takenBy={takenBy("visibility")} />
      </SettingsGroup>
      <SettingsGroup title={text.hide.title} footer={text.hide.footer}>
        <HideShortcutRows kind="minimize" settings={minimize} onChange={updateMinimize} takenBy={takenBy("hide")} />
      </SettingsGroup>
      {clipboard.enabled && (
        <SettingsGroup title={t.settings.categories.clipboard}>
          <ClipboardShortcutRows clipboardSettings={clipboard} onClipboardSettingsChange={updateClipboard} takenBy={takenBy("clipboard")} />
        </SettingsGroup>
      )}
      {settings.translationEnabled && (
        <SettingsGroup title={t.settings.categories.translation}>
          <TranslationShortcutRows settings={translation} onSettingsChange={updateTranslation} takenBy={takenBy("translation")} />
        </SettingsGroup>
      )}
      {settings.musicEnabled && (
        <SettingsGroup title={t.settings.categories.music}>
          <MusicShortcutRows shortcuts={music} onChange={updateMusic} takenBy={(shortcut, action) => takenBy(`music-${action}`)(shortcut)} />
        </SettingsGroup>
      )}
      <p className="settings-group__footer">{text.globalHint}</p>
    </>
  );
}
