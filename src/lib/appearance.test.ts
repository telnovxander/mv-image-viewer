import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, parseSettings } from "./settings";
import { resolveTheme, toggleMode } from "./theme";

describe("resolveTheme", () => {
  it("follows the system for 'system' and keeps a manual choice", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("toggleMode", () => {
  it("switches between Sichel and Vollmond", () => {
    expect(toggleMode("sichel")).toBe("vollmond");
    expect(toggleMode("vollmond")).toBe("sichel");
  });
});

describe("parseSettings", () => {
  it("reads valid settings", () => {
    expect(parseSettings('{"theme":"dark","mode":"vollmond","background":"checker"}')).toEqual({
      version: 2,
      theme: "dark",
      mode: "sichel",
      background: "checker",
      language: null,
      sort: "name",
      cacheMb: 512,
      slideSeconds: 3,
      thumbnails: false,
      barPinned: true,
      protectedFolders: [],
      batchPresets: [],
    });
    expect(parseSettings('{"protectedFolders":["D:\\\\Archiv",7,""]}').protectedFolders).toEqual(["D:\\Archiv"]);
    expect(parseSettings('{"thumbnails":true}').thumbnails).toBe(true);
    expect(parseSettings('{"thumbnails":"yes"}').thumbnails).toBe(false);
    expect(parseSettings('{"slideSeconds":10}').slideSeconds).toBe(10);
    expect(parseSettings('{"slideSeconds":0}').slideSeconds).toBe(3);
    expect(parseSettings('{"sort":"modified","cacheMb":1024}')).toMatchObject({ sort: "modified", cacheMb: 1024 });
    expect(parseSettings('{"sort":"size","cacheMb":1}')).toMatchObject({ sort: "name", cacheMb: 512 });
    expect(parseSettings('{"language":"de"}').language).toBe("de");
    expect(parseSettings('{"language":"<script>"}').language).toBeNull();
  });

  it("IV-29: always starts in Sichel, the stored mode is not read", () => {
    expect(parseSettings('{"mode":"vollmond"}').mode).toBe("sichel");
    expect(parseSettings('{"mode":"sichel"}').mode).toBe("sichel");
  });

  it("IV-29: the slideshow defaults to 3 seconds; the old default 4 moves to 3, a chosen value stays", () => {
    expect(DEFAULT_SETTINGS.slideSeconds).toBe(3);
    expect(parseSettings('{"slideSeconds":4}').slideSeconds).toBe(3);
    expect(parseSettings('{"version":2,"slideSeconds":4}').slideSeconds).toBe(4);
    expect(parseSettings('{"slideSeconds":7}').slideSeconds).toBe(7);
    expect(parseSettings('{"version":2,"slideSeconds":12}').slideSeconds).toBe(12);
  });

  it("falls back to defaults for missing, broken or unknown values", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("{not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{"theme":"pink","mode":42,"background":"plaid"}')).toEqual(DEFAULT_SETTINGS);
  });
});

describe("the pin of the top bar (IV-26)", () => {
  it("is pinned by default and remembers being unpinned", () => {
    expect(parseSettings(null).barPinned).toBe(true);
    expect(parseSettings(JSON.stringify({ barPinned: false })).barPinned).toBe(false);
    expect(parseSettings(JSON.stringify({ barPinned: "no" })).barPinned).toBe(true);
  });
});
