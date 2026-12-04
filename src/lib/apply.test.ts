import { describe, expect, it } from "vitest";
import { changeLines, MAX_LINES } from "./apply";
import type { PlannedChange } from "./backend";

import type { TFunction } from "i18next";

const t = ((key: string, o: Record<string, unknown> = {}) => `${key}(${Object.values(o).join("|")})`) as unknown as TFunction;
const change = (field: string, before: string | null, after: string | null, path = "D:\\Photo\\IMG_20170714_225144.jpg"): PlannedChange => ({ path, field, before, after, suspicious: false });

describe("changeLines (IV-27: the preview now → after)", () => {
  it("names the file, the date that changes, before and after", () => {
    const [line] = changeLines([change("file_modified", "2018-08-07T21:29:12", "2017-07-14T22:51:44")], "de", t);
    expect(line.text).toBe("tools.line_date(IMG_20170714_225144.jpg|tools.field_file_modified()|07.08.18, 21:29:12|14.07.17, 22:51:44)");
    expect(line.path).toBe("D:\\Photo\\IMG_20170714_225144.jpg");
  });

  it("a missing date before is a dash; a file to the Recycle Bin says so", () => {
    expect(changeLines([change("taken", null, "2017-07-14T22:51:44")], "de", t)[0].text).toContain("|—|");
    expect(changeLines([change("trash", null, null, "/a/b.jpg")], "en", t)[0].text).toBe("tools.line_trash(b.jpg)");
  });

  it("IV-29: the creation date of a file has its own name", () => {
    expect(changeLines([change("file_created", null, "2017-07-14T22:51:44")], "de", t)[0].text).toContain("tools.field_file_created()");
  });

  it("lists at most MAX_LINES changes", () => {
    const many = Array.from({ length: MAX_LINES + 5 }, (_, i) => change("trash", null, null, `/x/${i}.jpg`));
    expect(changeLines(many, "en", t)).toHaveLength(MAX_LINES);
  });
});
