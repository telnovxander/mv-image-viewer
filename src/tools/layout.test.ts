import { describe, expect, it } from "vitest";
import styles from "../styles.css?raw";

const rule = (selector: string) => {
  const start = styles.indexOf(`\n${selector} {`);
  return start < 0 ? "" : styles.slice(start, styles.indexOf("}", start));
};

// IV-27: Vollmond's tools went past the bottom edge of the window and their buttons could not be
// reached. Every dialog now scrolls inside the window, and the next step of a tool sticks to the
// bottom of it.
describe("the Vollmond window fits the screen (IV-27)", () => {
  it("a dialog is never taller than the window and scrolls", () => {
    const dialog = rule(".dialog");
    expect(dialog).toMatch(/max-height: calc\(100vh - 32px\)/);
    expect(dialog).toMatch(/overflow-y: auto/);
  });

  it("the title with the cross stays at the top while it scrolls", () => {
    expect(rule(".dialog__header")).toMatch(/position: sticky/);
  });

  it("the bar with the next step (preview, apply, result) stays at the bottom", () => {
    const actions = rule(".tools__actions");
    expect(actions).toMatch(/position: sticky/);
    expect(actions).toMatch(/bottom: -16px/);
    expect(rule(".tools__apply")).toMatch(/overflow-y: auto/);
  });
});
