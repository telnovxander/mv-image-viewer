// IV-26: letter shortcuts work on any keyboard layout. `event.key` is the character the layout
// types ("к" for R on the Russian layout, so R, W, F, T… did nothing there); a Latin letter is
// taken as it is (Z stays Z on a German keyboard), any other character falls back to the key's
// place on the keyboard (`event.code`, "KeyR").

export interface KeyLike {
  key: string;
  code: string;
}

/** The Latin letter of a key press, lower case, or null for keys that are not letters. */
export function letterOf(event: KeyLike): string | null {
  if (/^[a-z]$/i.test(event.key)) return event.key.toLowerCase();
  if (event.key.length !== 1) return null;
  const place = /^Key([A-Z])$/.exec(event.code);
  return place ? place[1].toLowerCase() : null;
}

/** IV-26: W A S D move an enlarged image (the arrows always browse); x and y in steps. */
export function panDirection(letter: string | null): { x: number; y: number } | null {
  switch (letter) {
    case "w":
      return { x: 0, y: 1 };
    case "s":
      return { x: 0, y: -1 };
    case "a":
      return { x: 1, y: 0 };
    case "d":
      return { x: -1, y: 0 };
    default:
      return null;
  }
}

export interface ViewKeyEvent extends KeyLike {
  ctrlKey: boolean;
  shiftKey: boolean;
}

/** What a key does to the shown image (ImageView); null leaves the key to App (browsing etc.). */
export type ViewKey =
  | { kind: "fit" | "zoom_in" | "zoom_out" | "actual" }
  | { kind: "pan"; x: number; y: number }
  /** W A S D on a fitted image: nothing to move, and the letter does nothing else. */
  | { kind: "none" };

/**
 * IV-26: ← → are never taken here, so they always browse, also while the image is enlarged;
 * W A S D (and ↑ ↓) move an enlarged image.
 */
export function viewKey(event: ViewKeyEvent, movable: boolean): ViewKey | null {
  const key = event.key;
  if (event.ctrlKey) {
    if (key === "0" || key === ")") return { kind: "fit" };
    if (key === "+" || key === "=") return { kind: "zoom_in" };
    if (key === "-" || key === "_") return { kind: "zoom_out" };
    return null;
  }
  if (key === "1") return { kind: "actual" };
  const wasd = event.shiftKey ? null : panDirection(letterOf(event));
  if (wasd) return movable ? { kind: "pan", ...wasd } : { kind: "none" };
  if ((key === "ArrowUp" || key === "ArrowDown") && movable) return { kind: "pan", x: 0, y: key === "ArrowUp" ? 1 : -1 };
  return null;
}
