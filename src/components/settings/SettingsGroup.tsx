import type { ReactNode } from "react";
import "./SettingsGroup.css";

/**
 * A group of settings: a bold title above a card of rows divided by hairlines, and
 * an optional grey footnote under the card for what concerns the whole group.
 *
 * `collapsible` folds the group like a plugin on the Plugins page: only the title (and a short
 * `badge`, such as "On") shows until it is opened, so a long page of groups stays short. A group
 * that has to be found by search opens by itself (settingsJump.ts).
 */
export function SettingsGroup({
  title,
  action,
  footer,
  collapsible,
  badge,
  children,
}: {
  title?: string;
  /** A small control at the right end of the title line, such as a text link. */
  action?: ReactNode;
  footer?: ReactNode;
  /** Fold the group, closed until the user opens it. Needs a title. */
  collapsible?: boolean;
  /** A short state shown beside the title of a collapsible group while it is closed. */
  badge?: string;
  children: ReactNode;
}) {
  const body = (
    <>
      <div className="settings-group__card">{children}</div>
      {footer ? <div className="settings-group__footer">{footer}</div> : null}
    </>
  );
  if (collapsible && title) {
    return (
      <section className="settings-group settings-group--collapsible">
        <details className="settings-group__fold">
          <summary className="settings-group__summary">
            <h2 className="settings-group__title">{title}</h2>
            {badge ? <span className="settings-group__badge">{badge}</span> : null}
            <span className="settings-group__chevron" aria-hidden="true" />
          </summary>
          <div className="settings-group__fold-body">{body}</div>
        </details>
      </section>
    );
  }
  return (
    <section className="settings-group">
      {title || action ? (
        <div className="settings-group__header">
          {title ? <h2 className="settings-group__title">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {body}
    </section>
  );
}
