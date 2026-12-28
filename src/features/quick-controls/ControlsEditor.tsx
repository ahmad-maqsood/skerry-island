import { Fragment, type KeyboardEvent, type ReactNode } from "react";
import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { usePointerReorder } from "../../components/reorder/usePointerReorder.ts";
import { useTranslation } from "../../i18n";
import { moveItem } from "../../utils/order.ts";
import { TILE_IDS, TILES_PER_PAGE, tilesToSave, type TileId } from "./controlsLayout.ts";
import { tileFace } from "./tileModels.ts";
import { DEFAULT_CONTROLS_SETTINGS, type ControlsSettings } from "./types.ts";
import "./ControlsEditor.css";

type ControlsEditorProps = {
  settings: ControlsSettings;
  /** The tiles on the page now, in order. */
  tiles: TileId[];
  unavailable: ReadonlySet<TileId>;
  hasBrightness: boolean;
  hasVolume: boolean;
  hasPowerMode: boolean;
  onChange: (changes: Partial<ControlsSettings>) => void;
  onDone: () => void;
};

/**
 * Edit controls: the tiles on the page (drag one, or use the arrow keys, to move it; the badge takes
 * it off), the ones that can be added, and switches for the sliders and the power mode bar. Only
 * what this PC can use is offered. Every change is saved as it is made.
 */
export function ControlsEditor({ settings, tiles, unavailable, hasBrightness, hasVolume, hasPowerMode, onChange, onDone }: ControlsEditorProps): ReactNode {
  const t = useTranslation().controls;
  const text = t.editor;
  const show = (next: TileId[]) => onChange({ tiles: tilesToSave(settings.tiles, next, unavailable) });
  const { containerRef, itemProps, draggingId } = usePointerReorder(tiles, show, "grid");
  const addable = TILE_IDS.filter((id) => !unavailable.has(id) && !tiles.includes(id));

  const moveWithKeys = (id: TileId, event: KeyboardEvent) => {
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = moveItem(tiles, id, tiles.indexOf(id) + step);
    if (next !== tiles) show(next);
  };

  const extras = [
    { key: "showBrightness" as const, label: t.brightness, offered: hasBrightness },
    { key: "showVolume" as const, label: t.volume, offered: hasVolume },
    { key: "showPowerMode" as const, label: t.powerMode, offered: hasPowerMode },
  ].filter((extra) => extra.offered);

  return (
    <div className="controls-editor">
      <div className="controls-editor__bar">
        <h2 className="controls-editor__title">{text.title}</h2>
        <button className="controls-editor__reset" type="button" onClick={() => onChange(DEFAULT_CONTROLS_SETTINGS)}>
          <RotateCcw size={12} strokeWidth={2} aria-hidden="true" />
          {text.reset}
        </button>
        <button className="controls-editor__done" type="button" onClick={onDone}>
          <Check size={13} strokeWidth={2.5} aria-hidden="true" />
          {text.done}
        </button>
      </div>

      <p className="controls-editor__caption">{tiles.length > 0 ? text.shown : text.noneShown}</p>
      <ul className="controls-editor__grid" ref={(node) => { containerRef.current = node; }}>
        {tiles.map((id, index) => {
          const { icon: Icon, title } = tileFace(id, t);
          return (
            <Fragment key={id}>
              {/* Where the next page of the grid starts. */}
              {index > 0 && index % TILES_PER_PAGE === 0 && (
                <li className="controls-editor__page">{text.page(index / TILES_PER_PAGE + 1)}</li>
              )}
              <li className={`controls-editor__item${draggingId === id ? " controls-editor__item--dragging" : ""}`} {...itemProps(id)}>
                <button className="controls-editor__chip" type="button" aria-label={text.move(title)} onKeyDown={(event) => moveWithKeys(id, event)}>
                  <Icon size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{title}</span>
                </button>
                <button className="controls-editor__remove" type="button" aria-label={text.remove(title)} onClick={() => show(tiles.filter((tile) => tile !== id))}>
                  <Minus size={10} strokeWidth={3} aria-hidden="true" />
                </button>
              </li>
            </Fragment>
          );
        })}
      </ul>

      {addable.length > 0 && (
        <>
          <p className="controls-editor__caption">{text.more}</p>
          <ul className="controls-editor__grid">
            {addable.map((id) => {
              const { icon: Icon, title } = tileFace(id, t);
              return (
                <li key={id} className="controls-editor__item">
                  <button className="controls-editor__chip controls-editor__chip--add" type="button" aria-label={text.add(title)} onClick={() => show([...tiles, id])}>
                    <Icon size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{title}</span>
                    <Plus className="controls-editor__plus" size={13} strokeWidth={2.5} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {extras.length > 0 && (
        <div className="controls-editor__extras">
          {extras.map((extra) => (
            <button
              key={extra.key}
              className="controls-editor__extra"
              type="button"
              aria-pressed={settings[extra.key]}
              onClick={() => onChange({ [extra.key]: !settings[extra.key] })}
            >
              {settings[extra.key] && <Check size={12} strokeWidth={2.5} aria-hidden="true" />}
              {extra.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
