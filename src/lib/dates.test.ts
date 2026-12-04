import { describe, expect, it } from "vitest";
import type { DateRow } from "./backend";
import { datesFlow, DATE_ACTIONS, filterRows, fixableCount, stampText, visibleRows, withoutDate, type DatesFlow } from "./dates";

const stamp = "2023-05-12T14:30:00";
const row = (mismatch: boolean, taken: boolean): DateRow => ({
  path: "x.jpg",
  taken: taken ? stamp : null,
  from_name: null,
  modified: stamp,
  proposed: stamp,
  mismatch,
  suspicious: false,
  fixes: [],
});

describe("dates table (IV-14)", () => {
  it("filters", () => {
    const rows = [row(false, true), row(true, true), row(true, false)];
    expect(filterRows(rows, "all")).toHaveLength(3);
    expect(filterRows(rows, "mismatches")).toHaveLength(2);
    expect(filterRows(rows, "no_date_taken")).toHaveLength(1);
  });

  it("shows dates in the language and a dash for none", () => {
    expect(stampText(stamp, "de")).toBe("12.05.23, 14:30:00");
    expect(stampText(null, "de")).toBe("—");
  });

  it("renders only the rows in view of 50 000", () => {
    const [first, last] = visibleRows(22 * 25_000, 440, 50_000, 22);
    expect(first).toBe(24_990);
    expect(last - first).toBeLessThan(45);
  });
});

import { inputToStamp } from "../components/DateEditDialog";

describe("date input (IV-15)", () => {
  it("turns the date field into a stamp with seconds", () => {
    expect(inputToStamp("2023-05-12T14:30")).toBe("2023-05-12T14:30:00");
    expect(inputToStamp("2023-05-12T14:30:15")).toBe("2023-05-12T14:30:15");
    expect(inputToStamp("")).toBeNull();
  });
});

describe("the dates tool flow (IV-29)", () => {
  const start: DatesFlow<string> = { chosen: new Set(["a.jpg", "b.jpg", "c.png"]), preview: null, previewOf: null };

  it("a preview never resets the chosen photos", () => {
    const shown = datesFlow(start, { type: "preview", preview: "plan", of: "chosen" });
    expect([...shown.chosen]).toEqual(["a.jpg", "b.jpg", "c.png"]);
    expect(shown.preview).toBe("plan");
    const folder = datesFlow(shown, { type: "preview", preview: "folder plan", of: "folder" });
    expect([...folder.chosen]).toEqual(["a.jpg", "b.jpg", "c.png"]);
    const closed = datesFlow(folder, { type: "close_preview" });
    expect(closed.preview).toBeNull();
    expect([...closed.chosen]).toEqual(["a.jpg", "b.jpg", "c.png"]);
  });

  it("changing the choice or the settings closes a preview that no longer matches, and keeps the rest", () => {
    const shown = datesFlow(start, { type: "preview", preview: "plan", of: "chosen" });
    const toggled = datesFlow(shown, { type: "toggle", path: "b.jpg" });
    expect(toggled.preview).toBeNull();
    expect([...toggled.chosen]).toEqual(["a.jpg", "c.png"]);
    const changed = datesFlow(datesFlow(toggled, { type: "preview", preview: "p2", of: "chosen" }), { type: "settings_changed" });
    expect(changed.preview).toBeNull();
    expect([...changed.chosen]).toEqual(["a.jpg", "c.png"]);
    expect(datesFlow(start, { type: "settings_changed" })).toBe(start);
  });

  it("\"from the date taken\" is the first way; counts for the buttons", () => {
    expect(DATE_ACTIONS[0]).toBe("from_metadata");
    const rows: DateRow[] = [
      { ...row(true, true), path: "a.jpg", fixes: ["file_modified"] },
      { ...row(true, false), path: "b.jpg", fixes: ["taken"], suspicious: true },
      { ...row(false, false), path: "c.png", proposed: null },
    ];
    expect(fixableCount(rows, false)).toBe(1);
    expect(fixableCount(rows, true)).toBe(2);
    expect(withoutDate(rows, new Set(["a.jpg", "c.png"]))).toBe(1);
  });
});
