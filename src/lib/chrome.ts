// The bars over the image follow one rule:
//
// - IV-26: the top bar has a pin. Pinned (the default), it is always in view; unpinned, it shows
//   only while the mouse is at the top of the window (TOP_ZONE) or over the bar itself — also in
//   full screen. The choice is a setting (`barPinned`);
// - the side arrows (IV-23) appear only while the mouse is near the left or right edge
//   (EDGE_ZONE), over the arrow; a move in the middle of the photo does not show them;
// - IV-26: the thumbnails button appears while the mouse is near the bottom (BOTTOM_ZONE) or over
//   the film strip: it shows the strip, and on top of the strip it hides it again;
// - the bars stay while a button on them has the keyboard focus, while a menu or a dialog is
//   open, and on the empty screen.
//
// The mouse pointer hides CHROME_HIDE_MS after the mouse stops (nothing else depends on it).
// IV/PROJECT.md, "Внешний вид"; the "?" help describes the same rule.
export const CHROME_HIDE_MS = 2000;

export interface ChromeState {
  /** IV-26: the top bar is pinned and always in view. */
  pinned: boolean;
  /** IV-26: the mouse is at the top of the window, where the bar is. */
  nearTop: boolean;
  /** The mouse is over a bar or an arrow, or one of their buttons has the keyboard focus. */
  overBar: boolean;
  dialogOpen: boolean;
  /** The right-click menu or the "?" menu is open. */
  menuOpen: boolean;
  /** Nothing is open yet: the empty screen keeps its controls in view. */
  empty: boolean;
}

/** Whether the top bar is in view. */
export function chromeVisible(state: ChromeState): boolean {
  return state.pinned || state.nearTop || state.empty || state.dialogOpen || state.menuOpen || state.overBar;
}

/** How near the top edge the mouse brings up an unpinned top bar, in pixels (IV-26). */
export const TOP_ZONE = 48;

/** Whether the mouse at height y is where the top bar is (IV-26). */
export function atTop(y: number, zone = TOP_ZONE): boolean {
  return y >= 0 && y < zone;
}

/** How near the bottom edge the mouse brings up the thumbnails button, in pixels (IV-26). */
export const BOTTOM_ZONE = 96;

/** Whether the mouse at height y is near the bottom of a window `height` high (IV-26). */
export function atBottom(y: number, height: number, zone = BOTTOM_ZONE): boolean {
  if (height <= 0) return false;
  return y > height - Math.min(zone, height / 3);
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Whether a mouse move event is a real move. Chromium also sends `mousemove` without any movement
 * when the picture under a still mouse changes (a new image after a key press); that must not
 * bring the bars back.
 */
export function movedFrom(last: Point | null, x: number, y: number): boolean {
  return last === null || last.x !== x || last.y !== y;
}

/** How near the left or right edge the mouse brings up the side arrow, in pixels (IV-23). */
export const EDGE_ZONE = 96;

/** The side whose arrow the mouse calls up: -1 left, 1 right, null in the middle (IV-23). */
export function edgeAt(x: number, width: number, zone = EDGE_ZONE): -1 | 1 | null {
  if (width <= 0) return null;
  const near = Math.min(zone, width / 3);
  if (x < near) return -1;
  if (x > width - near) return 1;
  return null;
}

/** How long the "Esc or F11 — leave full screen" hint stays (IV-23). */
export const FULLSCREEN_HINT_MS = 2500;

/**
 * Esc in Sichel (IV-23): a running slideshow stops first and full screen stays; the next Esc
 * leaves full screen; only then Esc means nothing here.
 */
export function escapeStep(slideshow: boolean, fullscreen: boolean): "stop_slideshow" | "leave_fullscreen" | null {
  if (slideshow) return "stop_slideshow";
  if (fullscreen) return "leave_fullscreen";
  return null;
}
