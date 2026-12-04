// The dates table of Vollmond (IV-14): filters and the text of a date, pure and tested.
import type { DateRow, Stamp } from "./backend";

export type DateFilter = "all" | "mismatches" | "no_date_taken";

export function filterRows(rows: readonly DateRow[], filter: DateFilter): DateRow[] {
  if (filter === "mismatches") return rows.filter((r) => r.mismatch);
  if (filter === "no_date_taken") return rows.filter((r) => r.taken === null);
  return rows.slice();
}

/** A stamp shown in the language of the interface (it is a local wall-clock time, no zone). */
export function stampText(stamp: Stamp | null, language: string): string {
  if (!stamp) return "—";
  const [y, mo, d, h, mi, s] = stamp.split(/\D/).map(Number);
  const date = new Date(y, mo - 1, d, h, mi, s);
  return new Intl.DateTimeFormat(language, { dateStyle: "short", timeStyle: "medium" }).format(date);
}

/** The visible rows of a list scrolled to `top`, `height` high, with fixed `rowHeight`. */
export function visibleRows(top: number, height: number, count: number, rowHeight: number, overscan = 10): [number, number] {
  if (count <= 0 || height <= 0) return [0, 0];
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count, Math.ceil((top + height) / rowHeight) + overscan);
  return [first, Math.max(first, last)];
}

/** IV-29: what the dates tool does with the chosen photos; "from_metadata" comes first. */
export const DATE_ACTIONS = ["from_metadata", "same", "step", "shift", "approximate"] as const;
export type DateAction = (typeof DATE_ACTIONS)[number];

/** Photos the folder fix would change (suspicious ones only when they are ticked). */
export function fixableCount(rows: readonly DateRow[], withSuspicious: boolean): number {
  return rows.filter((r) => r.fixes.length > 0 && (withSuspicious || !r.suspicious)).length;
}

/** Chosen photos with no date at all (no EXIF, nothing in the name): "from the date taken" leaves them out. */
export function withoutDate(rows: readonly DateRow[], chosen: ReadonlySet<string>): number {
  return rows.filter((r) => chosen.has(r.path) && r.proposed === null).length;
}

/**
 * IV-29: the choice of photos and the open preview of the dates tool. Alex: "the Preview button
 * just resets what I chose" — so the rules are explicit and tested: a preview never touches the
 * choice; changing the choice or the way of setting dates closes a preview that no longer matches
 * (it is never applied stale), and keeps everything else.
 */
export interface DatesFlow<P> {
  chosen: ReadonlySet<string>;
  preview: P | null;
  /** What the open preview is of: the chosen photos or the whole folder. */
  previewOf: "chosen" | "folder" | null;
}

export type DatesFlowEvent<P> =
  | { type: "toggle"; path: string }
  | { type: "choose"; paths: readonly string[] }
  | { type: "settings_changed" }
  | { type: "preview"; preview: P; of: "chosen" | "folder" }
  | { type: "close_preview" };

export function datesFlow<P>(state: DatesFlow<P>, event: DatesFlowEvent<P>): DatesFlow<P> {
  switch (event.type) {
    case "toggle": {
      const chosen = new Set(state.chosen);
      if (chosen.has(event.path)) chosen.delete(event.path);
      else chosen.add(event.path);
      return { chosen, preview: null, previewOf: null };
    }
    case "choose":
      return { chosen: new Set(event.paths), preview: null, previewOf: null };
    case "settings_changed":
      return state.preview === null ? state : { ...state, preview: null, previewOf: null };
    case "preview":
      return { ...state, preview: event.preview, previewOf: event.of };
    case "close_preview":
      return { ...state, preview: null, previewOf: null };
  }
}
