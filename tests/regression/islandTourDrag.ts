import { act } from "react";

/**
 * A mouse drag of the element matching `from` across the one matching `to`: press, a first move
 * far enough to start the drag, a move over `to`, then release there and the click that follows.
 */
export async function drag(from: string, to: string) {
  const source = document.querySelector<HTMLElement>(from)!;
  const target = document.querySelector<HTMLElement>(to)!.getBoundingClientRect();
  const start = source.getBoundingClientRect();
  const fire = (type: string, x: number) => source.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, button: 0, clientX: x, clientY: start.top + start.height / 2 }));
  await act(async () => { fire("pointerdown", start.left + 2); });
  await act(async () => { fire("pointermove", start.left + 10); });
  await act(async () => { fire("pointermove", target.left + target.width / 2); });
  await act(async () => { fire("pointerup", target.left + target.width / 2); source.click(); });
}
