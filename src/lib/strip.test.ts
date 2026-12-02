import { describe, expect, it } from "vitest";
import { CELL, centeredScroll, followScroll, visibleRange } from "./strip";

describe("film strip (IV-08)", () => {
  it("renders only the cells in view and a few around", () => {
    expect(visibleRange(0, CELL * 10, 10_000)).toEqual([0, 16]);
    const [first, last] = visibleRange(CELL * 5000, CELL * 12, 10_000);
    expect(first).toBe(4994);
    expect(last).toBe(5018);
    expect(last - first).toBeLessThan(40);
    expect(visibleRange(0, 800, 3)).toEqual([0, 3]);
    expect(visibleRange(0, 800, 0)).toEqual([0, 0]);
  });

  it("puts the current image in the middle, within the ends", () => {
    expect(centeredScroll(0, CELL * 9, 100)).toBe(0);
    expect(centeredScroll(50, CELL * 9, 100)).toBe(50 * CELL + CELL / 2 - (CELL * 9) / 2);
    expect(centeredScroll(99, CELL * 9, 100)).toBe(100 * CELL - CELL * 9);
    expect(centeredScroll(5, CELL * 20, 8)).toBe(0);
  });
});

describe("film strip follows the current image (IV-28)", () => {
  const width = CELL * 10 + 30; // ten whole cells and a part of the eleventh
  const fullyVisible = (i: number, left: number) => i * CELL >= left && (i + 1) * CELL <= left + width;

  it("does not move while the current one and its neighbours are in view", () => {
    // A click on any thumbnail away from the edges, or a step to it, keeps the strip still.
    for (let i = 21; i <= 28; i++) expect(followScroll(i, CELL * 20, width, 100)).toEqual({ left: CELL * 20, far: false });
  });

  it("steps past the right edge just far enough to show the next one", () => {
    const { left, far } = followScroll(29, CELL * 20, width, 100);
    expect(far).toBe(false);
    expect(fullyVisible(29, left)).toBe(true);
    expect(fullyVisible(30, left)).toBe(true);
    expect(fullyVisible(28, left)).toBe(true);
    expect(left - CELL * 20).toBeLessThanOrEqual(CELL); // one cell, not a jump to the middle
  });

  it("steps past the left edge just far enough to show the previous one", () => {
    const { left, far } = followScroll(20, CELL * 20, width, 100);
    expect(far).toBe(false);
    expect(left).toBe(CELL * 19);
    expect(fullyVisible(19, left)).toBe(true);
  });

  it("walking through the folder keeps both neighbours visible at every step", () => {
    let left = 0;
    for (let i = 0; i < 100; i++) {
      const next = followScroll(i, left, width, 100);
      expect(next.far).toBe(false);
      expect(next.left - left).toBeLessThanOrEqual(CELL); // never jumps
      left = next.left;
      for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < 100) expect(fullyVisible(j, left)).toBe(true);
    }
    for (let i = 99; i >= 0; i--) {
      const next = followScroll(i, left, width, 100);
      expect(left - next.left).toBeLessThanOrEqual(CELL);
      left = next.left;
      for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < 100) expect(fullyVisible(j, left)).toBe(true);
    }
  });

  it("a jump far away (Home, End) puts the current one in the middle", () => {
    expect(followScroll(0, CELL * 50, width, 100)).toEqual({ left: 0, far: true });
    expect(followScroll(99, 0, width, 100)).toEqual({ left: centeredScroll(99, width, 100), far: true });
    expect(followScroll(60, 0, width, 100)).toEqual({ left: centeredScroll(60, width, 100), far: true });
  });

  it("stays within the ends and copes with tiny strips and folders", () => {
    expect(followScroll(0, 0, width, 100)).toEqual({ left: 0, far: false });
    expect(followScroll(99, CELL * 90 - 30, width, 100).left).toBe(100 * CELL - width);
    expect(followScroll(3, 0, width, 5)).toEqual({ left: 0, far: false });
    expect(followScroll(5, 0, CELL * 2, 10).left).toBeGreaterThan(0); // two cells wide: no neighbours kept
    const narrow = followScroll(5, 0, CELL * 2, 10).left;
    expect(5 * CELL >= narrow && 6 * CELL <= narrow + CELL * 2).toBe(true);
    expect(followScroll(0, 0, 0, 10)).toEqual({ left: 0, far: false });
  });
});
