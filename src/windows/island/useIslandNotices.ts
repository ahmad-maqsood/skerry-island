import { useCallback, useState } from "react";
import { useSystemNotifications } from "../../features/messages/system-notifications/useSystemNotifications";
import type { IslandSettings } from "../../features/appearance/types";
import { useTranslation } from "../../i18n";
import type { PreviewKind } from "../../features/messages/messagePreview";
import type { IslandMode } from "./types";
import { canPreviewNotice, expandsPreview, previewSecondsFor } from "./noticeRules";
import { useHeldPreview } from "./useHeldPreview";
import { useAlertPreview } from "./useAlertPreview";

/** What can pop up on the collapsed island: generic system notifications. */
export function useIslandNotices(
  settings: IslandSettings,
  { mode, isTucked, quiet, focusing = false, doNotDisturb = false }: { mode: IslandMode; isTucked: boolean; quiet: boolean; focusing?: boolean; doNotDisturb?: boolean },
) {
  const canPreviewMessages = !doNotDisturb && canPreviewNotice(settings, quiet, mode, isTucked);
  // A preview that expands stays for the expanded duration, any other for the normal one.
  const previewSeconds = (shown: { kind?: PreviewKind }) => previewSecondsFor(settings, quiet, expandsPreview(settings, shown.kind), shown.kind);
  const t = useTranslation().messages;
  const systemNotifications = useSystemNotifications(canPreviewMessages, previewSeconds,
    { active: focusing, title: t.focusTitle, body: t.focusSummary });

  const heldPreview = useHeldPreview(systemNotifications.preview, !quiet && !doNotDisturb);
  // The preview the user sent away (minimize). It stays dismissed: the cursor on the island holds a
  // preview past its seconds, and a showing preview slides a tucked island back out, so without this
  // the minimize button only flickered.
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  // A plugin alert outranks other pop-ups and cannot be minimized away: only "Mark as seen" ends it.
  // It ignores "reveal on message", but game mode still decides whether anything shows.
  const alert = useAlertPreview(!doNotDisturb && mode === "collapsed" && (!quiet || settings.gameShowNotices));
  const preview = alert ?? (heldPreview && heldPreview.receivedAt !== dismissedAt ? heldPreview : null);
  const live = systemNotifications.preview;
  const hasMessagePreview = Boolean((live && live.receivedAt !== dismissedAt) || preview);

  const currentAt = (live ?? heldPreview)?.receivedAt ?? null;
  const dismissPreview = useCallback(() => {
    if (currentAt !== null) setDismissedAt(currentAt);
  }, [currentAt]);

  return { systemNotifications, preview, hasMessagePreview, dismissPreview, canPreviewMessages };
}
