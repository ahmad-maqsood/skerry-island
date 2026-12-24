import { useEffect, useState } from "react";
import { ShortcutRecordButton } from "../../components/controls/ShortcutRecordButton";
import { ShortcutResetButton } from "../../components/controls/ShortcutResetButton";
import { SettingsToggleRow } from "../../components/settings/SettingsToggleRow";
import { useTranslation } from "../../i18n";
import { buildShortcutFromEvent } from "../clipboard/shortcut";
import { SHORTCUT_KINDS, type ShortcutKind } from "./kinds";
import type { HideShortcutSettings } from "./model";
import "../clipboard/ClipboardSettingsSection.css";

/**
 * The switch for the hide shortcut and its keys, recorded in place like the other shortcuts.
 * New keys are saved only once Windows accepts them; refused ones leave the old keys in place.
 */
export function HideShortcutRows({ kind, settings, onChange, takenBy }: {
  kind: ShortcutKind;
  settings: HideShortcutSettings;
  onChange: (settings: HideShortcutSettings) => void;
  takenBy: (shortcut: string) => string | null;
}) {
  const t = useTranslation();
  const text = kind === "minimize" ? t.settings.shortcuts.hide : t.settings.shortcuts.visibility;
  const { defaultShortcut, set, getError, listenStatus } = SHORTCUT_KINDS[kind];
  const [registerError, setRegisterError] = useState<string | null>(null);
  /** Why the latest recording was not taken. */
  const [rejected, setRejected] = useState("");
  const { enabled, shortcut } = settings;

  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | undefined;
    let received = false;
    void listenStatus((error) => {
      received = true;
      if (!cancelled) setRegisterError(error);
    }).then((unlisten) => {
      if (cancelled) { unlisten(); return; }
      stop = unlisten;
      return getError().then((error) => { if (!cancelled && !received) setRegisterError(error); });
    }).catch((error) => console.error("Failed to read the hide shortcut status", error));
    return () => { cancelled = true; stop?.(); };
  }, [getError, listenStatus]);

  const apply = (next: string) => {
    const owner = takenBy(next);
    setRejected(owner ? t.settings.shortcuts.taken(next, owner) : "");
    if (owner) return;
    // The old keys are still in use unless they had already failed to register.
    const kept = registerError ? undefined : shortcut;
    void set(true, next)
      .then(() => {
        setRegisterError(null);
        onChange({ enabled: true, shortcut: next });
      })
      .catch((failure) => {
        console.warn("Hide shortcut not registered:", failure);
        setRejected(t.settings.shortcuts.registerFailed(next, kept));
      });
  };
  const error = enabled
    ? rejected || (registerError ? `${t.settings.shortcuts.registerFailed(shortcut)} ${registerError}` : "")
    : "";

  return (
    <>
      <SettingsToggleRow
        title={text.enable}
        description={text.enableHint(shortcut)}
        checked={enabled}
        onChange={(next) => { setRejected(""); onChange({ ...settings, enabled: next }); }}
      />
      <div className="shortcut-row">
        <div className={`shortcut-control${enabled ? "" : " shortcut-control--disabled"}`}>
          <div className="shortcut-control__meta"><span>{text.keys}</span></div>
          <div className="shortcut-control__actions">
            <ShortcutResetButton label={t.settings.shortcuts.reset(defaultShortcut)}
              isDefault={shortcut === defaultShortcut} disabled={!enabled} onReset={() => apply(defaultShortcut)} />
            <ShortcutRecordButton
              shortcut={shortcut}
              pressKeysLabel={t.settings.clipboard.pressKeys}
              disabled={!enabled}
              toShortcut={buildShortcutFromEvent}
              onRecord={apply}
              onInterrupted={() => setRejected(t.settings.shortcuts.takenElsewhere)}
            />
          </div>
        </div>
        {error && <p className="shortcut-control__error" role="alert">{error}</p>}
      </div>
    </>
  );
}
