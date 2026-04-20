/**
 * Ref callback that scrolls the element into view when attached.
 *
 * Used as `ref={isHighlighted ? scrollIntoView : undefined}` on
 * dropdown list items so the highlighted item is always visible.
 */
export function scrollIntoView(node: HTMLElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}
