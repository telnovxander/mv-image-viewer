// The film strip (IV-08) is virtualized by hand: only the thumbnails in view (and a few around)
// exist in the page, so a folder of 10 000 photos scrolls like a folder of 10.

/** Width of one thumbnail cell with its gap, in CSS pixels. */
export const CELL = 88;

/** The cells to render for a strip scrolled to `scrollLeft` and `width` wide: [first, last). */
export function visibleRange(scrollLeft: number, width: number, count: number, overscan = 6): [number, number] {
  if (count <= 0 || width <= 0) return [0, 0];
  const first = Math.max(0, Math.floor(scrollLeft / CELL) - overscan);
  const last = Math.min(count, Math.ceil((scrollLeft + width) / CELL) + overscan);
  return [first, Math.max(first, last)];
}

/** The scroll position that puts cell `index` in the middle of a strip `width` wide. */
export function centeredScroll(index: number, width: number, count: number): number {
  const max = Math.max(0, count * CELL - width);
  return Math.min(max, Math.max(0, index * CELL + CELL / 2 - width / 2));
}

/** Where the strip scrolls when the current image becomes `index` (IV-28, like the thumbnail strip
 * of FastStone and of most viewers): the strip stays still while the current thumbnail and its
 * neighbours (`margin` on each side) are fully in view, so a click on a visible thumbnail never moves
 * it; a step past an edge moves it just far enough to show the next neighbour; a jump far outside the
 * view (Home, End, a deleted run) puts the current one in the middle. `far` tells the caller to jump
 * instead of gliding. */
export function followScroll(
  index: number,
  scrollLeft: number,
  width: number,
  count: number,
  margin = 1,
): { left: number; far: boolean } {
  const max = Math.max(0, count * CELL - width);
  const fits = Math.floor(width / CELL);
  if (count <= 0 || width <= 0 || fits < 1) return { left: Math.min(max, Math.max(0, scrollLeft)), far: false };
  const keep = Math.max(0, Math.min(margin, Math.floor((fits - 1) / 2)));
  const lo = Math.max(0, index - keep) * CELL;
  const hi = Math.min(count, index + keep + 1) * CELL;
  const view = Math.min(max, Math.max(0, scrollLeft));
  if (lo >= view && hi <= view + width) return { left: view, far: false };
  const cell = index * CELL;
  if (cell + CELL < view - width || cell > view + 2 * width) {
    return { left: centeredScroll(index, width, count), far: true };
  }
  const left = lo < view ? lo : hi - width;
  return { left: Math.min(max, Math.max(0, left)), far: false };
}
