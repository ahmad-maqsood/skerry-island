import { useState } from "react";
import { SettingsGroup } from "../../components/settings/SettingsGroup";
import { SettingsLinkButton } from "../../components/settings/SettingsLinkButton";
import { SettingsInput } from "../../components/settings/SettingsInput";
import { SettingsRow } from "../../components/settings/SettingsRow";
import { useTranslation } from "../../i18n";
import { getAudioSessions, type AudioSessionDiagnostic } from "./api";
import { diagnosticMessageKey } from "./diagnosticStatus";
import { MAX_SOURCE_NAME_LENGTH, sourceDisplayName } from "./sourceNames";
import { useMediaDiagnostics } from "./useMediaDiagnostics";
import { useSourceNames } from "./useSourceNames";
import "./MediaCompatibilitySection.css";

/** The player's own name, kept as typed until Enter or leaving the field saves it; empty clears it. */
function SourceNameInput({ saved, placeholder, ariaLabel, onCommit }: {
  saved: string; placeholder: string; ariaLabel: string; onCommit: (name: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const finish = () => {
    if (draft !== null) onCommit(draft);
    setDraft(null);
  };
  return (
    <SettingsInput
      value={draft ?? saved}
      placeholder={placeholder}
      aria-label={ariaLabel}
      maxLength={MAX_SOURCE_NAME_LENGTH}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={finish}
      onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
    />
  );
}

export function MediaCompatibilitySection() {
  const t = useTranslation();
  const { diagnostics, error } = useMediaDiagnostics();
  const { names, rename } = useSourceNames();
  const text = t.music.diagnostics;
  const footer = error ? <p>{error}</p> : diagnostics.players.length === 0 ? <p>{text.empty}</p> : <p>{t.music.sourceRenameHint}</p>;

  return (
    <SettingsGroup title={text.title} footer={footer}>
      {diagnostics.players.map((player) => {
        const key = diagnosticMessageKey(player.status);
        const message = key ? text[key] : undefined;
        const builtIn = sourceDisplayName({}, player.sourceAppId, player.label);
        return (
          <SettingsRow
            key={player.sourceAppId}
            title={sourceDisplayName(names, player.sourceAppId, player.label)}
            description={message}
          >
            <SourceNameInput
              saved={names[player.sourceAppId] ?? ""}
              placeholder={builtIn}
              ariaLabel={t.music.sourceRenameLabel(builtIn)}
              onCommit={(name) => rename(player.sourceAppId, name)}
            />
          </SettingsRow>
        );
      })}
    </SettingsGroup>
  );
}

/** Lists every program Windows hears on the output, on request: tells whether a sound (a browser tab, say) has a stream of its own. */
export function SoundCheckSection() {
  const text = useTranslation().music.soundCheck;
  const [sessions, setSessions] = useState<AudioSessionDiagnostic[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = () => {
    setBusy(true);
    getAudioSessions()
      .then((found) => { setSessions(found); setError(null); })
      .catch((failure: unknown) => setError(String(failure)))
      .finally(() => setBusy(false));
  };
  const footer = error ? <p>{error}</p> : sessions?.length === 0 ? <p>{text.none}</p> : <p>{text.hint}</p>;

  return (
    <SettingsGroup title={text.title} footer={footer}>
      <SettingsRow
        title={text.rowTitle}
        control={<SettingsLinkButton disabled={busy} onClick={check}>{busy ? text.checking : text.check}</SettingsLinkButton>}
      />
      {sessions?.map((session, index) => (
        <SettingsRow
          key={`${session.processId}-${index}`}
          title={session.systemSounds ? text.systemSounds : session.processName ?? text.unknownProgram}
          description={text.detail(session.processId, session.active, Math.round(session.peak * 100))}
        />
      ))}
    </SettingsGroup>
  );
}
