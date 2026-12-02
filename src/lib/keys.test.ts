import { describe, expect, it } from "vitest";
import { letterOf, panDirection, viewKey } from "./keys";

describe("letterOf (IV-26)", () => {
  it("takes a Latin letter as typed, in either case", () => {
    expect(letterOf({ key: "r", code: "KeyR" })).toBe("r");
    expect(letterOf({ key: "R", code: "KeyR" })).toBe("r");
  });

  it("works on the Russian layout: the key's place stands for the letter", () => {
    expect(letterOf({ key: "к", code: "KeyR" })).toBe("r");
    expect(letterOf({ key: "ц", code: "KeyW" })).toBe("w");
    expect(letterOf({ key: "Я", code: "KeyZ" })).toBe("z");
  });

  it("keeps the typed letter on a German keyboard (Z and Y swapped)", () => {
    expect(letterOf({ key: "z", code: "KeyY" })).toBe("z");
  });

  it("is null for keys that are not letters", () => {
    expect(letterOf({ key: "ArrowLeft", code: "ArrowLeft" })).toBeNull();
    expect(letterOf({ key: "1", code: "Digit1" })).toBeNull();
    expect(letterOf({ key: " ", code: "Space" })).toBeNull();
  });
});

describe("panDirection (IV-26)", () => {
  it("W A S D move the picture so that one sees further up, left, down, right", () => {
    expect(panDirection("w")).toEqual({ x: 0, y: 1 });
    expect(panDirection("a")).toEqual({ x: 1, y: 0 });
    expect(panDirection("s")).toEqual({ x: 0, y: -1 });
    expect(panDirection("d")).toEqual({ x: -1, y: 0 });
    expect(panDirection("r")).toBeNull();
    expect(panDirection(null)).toBeNull();
  });
});

describe("viewKey (IV-26)", () => {
  const press = (key: string, code = key, more: Partial<{ ctrlKey: boolean; shiftKey: boolean }> = {}) => ({ key, code, ctrlKey: false, shiftKey: false, ...more });

  it("← → are never taken by the enlarged image: they always browse", () => {
    for (const movable of [true, false]) {
      expect(viewKey(press("ArrowLeft"), movable)).toBeNull();
      expect(viewKey(press("ArrowRight"), movable)).toBeNull();
    }
  });

  it("W A S D and ↑ ↓ move an enlarged image, on any layout", () => {
    expect(viewKey(press("w", "KeyW"), true)).toEqual({ kind: "pan", x: 0, y: 1 });
    expect(viewKey(press("ф", "KeyA"), true)).toEqual({ kind: "pan", x: 1, y: 0 });
    expect(viewKey(press("ArrowDown"), true)).toEqual({ kind: "pan", x: 0, y: -1 });
  });

  it("on a fitted image W A S D do nothing and ↑ ↓ are left alone", () => {
    expect(viewKey(press("d", "KeyD"), false)).toEqual({ kind: "none" });
    expect(viewKey(press("ArrowUp"), false)).toBeNull();
  });

  it("keeps the zoom keys; W is no longer fit to the width", () => {
    expect(viewKey(press("0", "Digit0", { ctrlKey: true }), true)).toEqual({ kind: "fit" });
    expect(viewKey(press("+", "Equal", { ctrlKey: true }), true)).toEqual({ kind: "zoom_in" });
    expect(viewKey(press("1", "Digit1"), false)).toEqual({ kind: "actual" });
    expect(viewKey(press("W", "KeyW", { shiftKey: true }), true)).toBeNull();
  });
});
