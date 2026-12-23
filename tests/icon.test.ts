import { describe, expect, it } from "vitest";
import { INKPRINT_ICON } from "../src/icons";

describe("Inkprint icon", () => {
  it("uses Obsidian's 24px monochrome icon contract", () => {
    expect(INKPRINT_ICON).toContain('viewBox="0 0 24 24"');
    expect(INKPRINT_ICON).toContain("currentColor");
    expect(INKPRINT_ICON).not.toMatch(/(?:fill|stroke)="#[0-9a-f]{3,8}"/iu);
  });
});
