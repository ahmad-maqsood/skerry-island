import { useLayoutEffect, type RefObject } from "react";

/** Reports an element's layout height, again whenever it changes. */
export function useContentHeight(ref: RefObject<HTMLElement | null>, onHeight: ((height: number) => void) | undefined) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || !onHeight) return;
    // offsetHeight is the layout height: the island's scale transform does not change it.
    const measure = () => onHeight(element.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onHeight]);
}
