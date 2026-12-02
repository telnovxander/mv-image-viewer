// IV-27: the lines of the preview "now → after" that ApplyPanel lists (point 6), pure and tested.
import type { TFunction } from "i18next";
import type { PlannedChange } from "./backend";
import { stampText } from "./dates";

/** At most this many lines; the rest is counted. */
export const MAX_LINES = 200;

export interface ChangeLine {
  key: string;
  path: string;
  text: string;
  suspicious: boolean;
}


const nameOf = (path: string) => path.split(/[\\/]/).pop() ?? path;

/** "IMG_1.jpg · file date: 07.08.2018 21:29 → 14.07.2017 22:51"; "IMG_2.jpg → Recycle Bin". */
export function changeLines(changes: readonly PlannedChange[], language: string, t: TFunction): ChangeLine[] {
  return changes.slice(0, MAX_LINES).map((c, i) => {
    const name = nameOf(c.path);
    let text: string;
    if (c.field === "trash") text = t("tools.line_trash", { name });
    else if (c.field === "taken" || c.field === "file_modified") {
      text = t("tools.line_date", {
        name,
        field: t(c.field === "taken" ? "tools.field_taken" : "tools.field_file_modified"),
        before: stampText(c.before, language),
        after: stampText(c.after, language),
      });
    } else text = t("tools.line_field", { name, field: c.field, before: c.before ?? "—", after: c.after ?? "—" });
    return { key: `${i}:${c.path}:${c.field}`, path: c.path, text, suspicious: c.suspicious };
  });
}
