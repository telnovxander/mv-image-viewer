import { describe, expect, it } from "vitest";
import en from "../../locales/en.json";
import { IMAGE_MENU_ITEMS } from "./ImageMenu";

describe("the right-click menu (IV-26)", () => {
  it("has no \"Open with…\" item", () => {
    expect(IMAGE_MENU_ITEMS.map((item) => item.action)).not.toContain("open_with");
    expect(Object.keys(en.menu)).not.toContain("open_with");
  });

  it("keeps the other actions", () => {
    expect(IMAGE_MENU_ITEMS.map((item) => item.action)).toEqual(["slideshow", "fullscreen", "copy_image", "copy_path", "reveal", "delete"]);
  });
});
