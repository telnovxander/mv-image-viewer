import { describe, expect, it } from "vitest";
import { atBottom, atTop, BOTTOM_ZONE, chromeVisible, edgeAt, EDGE_ZONE, escapeStep, movedFrom, TOP_ZONE } from "./chrome";

const idle = { pinned: false, nearTop: false, overBar: false, dialogOpen: false, menuOpen: false, empty: false };

describe("chromeVisible (IV-26: the pin)", () => {
  it("a pinned bar is always in view", () => {
    expect(chromeVisible({ ...idle, pinned: true })).toBe(true);
  });

  it("an unpinned bar shows only while the mouse is at the top or over it", () => {
    expect(chromeVisible(idle)).toBe(false);
    expect(chromeVisible({ ...idle, nearTop: true })).toBe(true);
    expect(chromeVisible({ ...idle, overBar: true })).toBe(true);
  });

  it("stays with a dialog or a menu and on the empty screen", () => {
    expect(chromeVisible({ ...idle, dialogOpen: true })).toBe(true);
    expect(chromeVisible({ ...idle, menuOpen: true })).toBe(true);
    expect(chromeVisible({ ...idle, empty: true })).toBe(true);
  });
});

describe("atTop and atBottom (IV-26)", () => {
  it("the top zone is the bar's height", () => {
    expect(atTop(0)).toBe(true);
    expect(atTop(TOP_ZONE - 1)).toBe(true);
    expect(atTop(TOP_ZONE)).toBe(false);
    expect(atTop(400)).toBe(false);
  });

  it("the bottom zone calls up the thumbnails button, never more than a third of the window", () => {
    expect(atBottom(990, 1000)).toBe(true);
    expect(atBottom(1000 - BOTTOM_ZONE + 1, 1000)).toBe(true);
    expect(atBottom(500, 1000)).toBe(false);
    expect(atBottom(150, 240)).toBe(false);
    expect(atBottom(200, 240)).toBe(true);
    expect(atBottom(10, 0)).toBe(false);
  });
});

describe("movedFrom (IV-20)", () => {
  it("counts only a real move: a mousemove at the same place after a new image does not show the bars", () => {
    expect(movedFrom(null, 10, 10)).toBe(true);
    expect(movedFrom({ x: 10, y: 10 }, 10, 10)).toBe(false);
    expect(movedFrom({ x: 10, y: 10 }, 11, 10)).toBe(true);
  });
});

describe("the side arrows (IV-23)", () => {
  it("come up only near the left or right edge, not in the middle of the photo", () => {
    expect(edgeAt(10, 1000)).toBe(-1);
    expect(edgeAt(EDGE_ZONE - 1, 1000)).toBe(-1);
    expect(edgeAt(500, 1000)).toBeNull();
    expect(edgeAt(1000 - EDGE_ZONE + 1, 1000)).toBe(1);
    expect(edgeAt(990, 1000)).toBe(1);
  });

  it("a narrow window keeps a middle without arrows", () => {
    expect(edgeAt(100, 240)).toBeNull();
    expect(edgeAt(0, 0)).toBeNull();
  });
});

describe("Esc in full screen and the slideshow (IV-23)", () => {
  it("stops the slideshow first and keeps full screen, then leaves full screen", () => {
    expect(escapeStep(true, true)).toBe("stop_slideshow");
    expect(escapeStep(false, true)).toBe("leave_fullscreen");
    expect(escapeStep(true, false)).toBe("stop_slideshow");
    expect(escapeStep(false, false)).toBeNull();
  });
});
