import { describe, expect, it } from "vitest";
import type { DuplicateGroup } from "./backend";
import { defaultChoice, isProtected, toggleChoice, withoutFiles } from "./duplicates";

const file = (path: string) => ({ path, size: 1, modified: 0, taken: null, camera: null, width: null, height: null, hash: "h" });
const groups: DuplicateGroup[] = [{ files: [file("D:\\Fotos\\a.jpg"), file("D:\\Archiv\\a.jpg"), file("D:\\WhatsApp\\a.jpg")], keep: 0 }];

describe("duplicate choice (IV-17)", () => {
  it("deletes all but the kept one, never in a protected folder", () => {
    expect(defaultChoice(groups, [])).toEqual([["D:\\Archiv\\a.jpg", "D:\\WhatsApp\\a.jpg"]]);
    expect(defaultChoice(groups, ["d:/archiv/"])).toEqual([["D:\\WhatsApp\\a.jpg"]]);
    expect(isProtected("D:\\Archiv2\\a.jpg", ["D:\\Archiv"])).toBe(false);
  });

  it("never empties a group", () => {
    const choice = defaultChoice(groups, []);
    expect(toggleChoice(choice, groups, 0, "D:\\Fotos\\a.jpg")).toBe(choice);
    expect(toggleChoice(choice, groups, 0, "D:\\Archiv\\a.jpg")).toEqual([["D:\\WhatsApp\\a.jpg"]]);
  });
});

describe("withoutFiles (IV-27: after the Recycle Bin)", () => {
  const f = (path: string) => ({ path });
  it("the trashed files leave their groups, a group of one is gone, marks and qualities follow", () => {
    const groups = [
      { files: [f("a1"), f("a2"), f("a3")], best: 2, qualities: ["q1", "q2", "q3"] },
      { files: [f("b1"), f("b2")], best: 0, qualities: ["r1", "r2"] },
    ];
    const { groups: now, choice } = withoutFiles(groups, [["a1"], ["b2"]], ["a1", "b2"]);
    expect(now).toEqual([{ files: [f("a2"), f("a3")], best: 1, qualities: ["q2", "q3"] }]);
    expect(choice).toEqual([[]]);
  });

  it("keeps the kept file of exact duplicates", () => {
    const { groups } = withoutFiles([{ files: [f("x"), f("y"), f("z")], keep: 1 }], [["x"]], ["x"]);
    expect(groups[0]).toEqual({ files: [f("y"), f("z")], keep: 0 });
  });
});
