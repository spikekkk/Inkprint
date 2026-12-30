import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { en } from "../src/i18n/en";
import { zh } from "../src/i18n/zh";
import { setPrimaryButtonContent } from "../src/ui/PrimaryButton";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

describe("primary action buttons", () => {
  it("renders a separate plus symbol and action label", () => {
    const button = document.createElement("button");
    button.textContent = "＋ 新建笔记";

    setPrimaryButtonContent(button, "新建笔记");

    expect(button.children).toHaveLength(2);
    expect(button.children[0].classList.contains("zss-primary-button-icon")).toBe(true);
    expect(button.children[1].classList.contains("zss-primary-button-label")).toBe(true);
    expect(button.children[1].textContent).toBe("新建笔记");
    expect(button.textContent).toBe("新建笔记");
  });

  it("uses a flat theme-coloured button instead of a glossy capsule", () => {
    expect(styles).toMatch(
      /\.inkprint-view \.zss-app button\.zss-primary-button,\s*\.inkprint-view \.zss-app button\.zss-primary-button\.mod-cta\s*\{[^}]*border-radius:\s*10px;[^}]*background:\s*var\(--interactive-accent\);[^}]*background-image:\s*none;[^}]*box-shadow:\s*none;/s,
    );
  });

  it("does not bake the plus glyph into localised action labels", () => {
    expect(zh["tasks.new"]).toBe("新建待办");
    expect(zh["vault.newNote"]).toBe("新建笔记");
    expect(en["tasks.new"]).toBe("New task");
    expect(en["vault.newNote"]).toBe("New note");
  });
});
