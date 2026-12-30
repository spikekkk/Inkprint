import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  createEntryActionButton,
} from "../src/ui/EntryActionButton";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "s").exec(styles);
  return match?.[1] ?? "";
}

describe("entry action buttons", () => {
  it("renders an accessible icon-only button", () => {
    const parent = document.createElement("div");
    const onSelect = vi.fn();
    const button = createEntryActionButton(parent, {
      icon: "image",
      label: "分享成图",
      onSelect,
    });

    expect(button.classList.contains("zss-entry-action")).toBe(true);
    expect(button.textContent).toBe("");
    expect(button.getAttribute("aria-label")).toBe("分享成图");
    expect(button.getAttribute("title")).toBe("分享成图");
    expect(button.querySelector(".zss-entry-action-icon")).not.toBeNull();

    button.click();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("uses a compact hover/focus icon strip on desktop", () => {
    const actions = ruleBody(".zss-entry-actions");
    const action = ruleBody(".zss-entry-action");

    expect(actions).toContain("justify-content: flex-end;");
    expect(actions).toContain("opacity: 0;");
    expect(actions).toContain("pointer-events: none;");
    expect(styles).toMatch(
      /\.zss-entry:hover \.zss-entry-actions,[\s\S]*?\.zss-entry:focus-within \.zss-entry-actions\s*\{[^}]*opacity:\s*1;[^}]*pointer-events:\s*auto;/s,
    );
    expect(action).toContain("width: 28px;");
    expect(action).toContain("height: 28px;");
    expect(action).toContain("padding: 0;");
    expect(action).toContain("border-radius: 8px;");
  });

  it("keeps icon actions visible and touch-sized on mobile", () => {
    expect(styles).toMatch(
      /\.zss-entry-actions\s*\{[^}]*opacity:\s*1;[^}]*pointer-events:\s*auto;/s,
    );
    expect(styles).toMatch(
      /\.zss-entry button\.zss-entry-action\s*\{[^}]*width:\s*44px;[^}]*height:\s*44px;[^}]*min-height:\s*44px;[^}]*padding:\s*0;/s,
    );
  });
});
