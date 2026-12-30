import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

function ruleBody(selector: string, pick: (body: string) => boolean = () => true): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const matches = Array.from(
    styles.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "gs")),
  );
  return matches.map((match) => match[1] ?? "").filter(pick).at(-1) ?? "";
}

describe("desktop selection surfaces", () => {
  it("gives the active nav item an Inkprint tint, ink marker, and accent label", () => {
    const active = ruleBody("button.zss-nav-item.is-active", (body) =>
      body.includes("font-weight"),
    );
    const desktopActive = ruleBody(".inkprint-view button.zss-nav-item.is-active");
    const icon = ruleBody("button.zss-nav-item.is-active > span:first-child");
    const marker = ruleBody("button.zss-nav-item.is-active::before");

    expect(active).toMatch(/color:\s*var\(--text-accent\);/s);
    expect(active).toMatch(
      /background:\s*color-mix\(\s*in srgb,\s*var\(--background-modifier-hover\) 88%,\s*var\(--interactive-accent\) 12%\s*\);/s,
    );
    expect(active).toMatch(/font-weight:\s*var\(--font-medium\);/s);
    expect(desktopActive).toMatch(
      /background:\s*color-mix\(\s*in srgb,\s*var\(--background-modifier-hover\) 88%,\s*var\(--interactive-accent\) 12%\s*\);/s,
    );
    expect(desktopActive).toMatch(/color:\s*var\(--text-accent\);/s);
    expect(desktopActive).toMatch(/border-color:\s*transparent;/s);
    expect(desktopActive).toMatch(/box-shadow:\s*none;/s);
    expect(icon).toMatch(/color:\s*inherit;/s);
    expect(marker).toMatch(/width:\s*2px;/s);
    expect(marker).toMatch(/height:\s*20px;/s);
    expect(marker).toMatch(/background:\s*currentColor;/s);
    expect(marker).toMatch(/opacity:\s*0\.72;/s);
    expect(marker).toMatch(/box-shadow:\s*none;/s);
  });

  it("keeps neutral translucent elevation for non-navigation selections", () => {
    expect(styles).toMatch(
      /\.inkprint-view \.zss-task-range button\.is-active,[\s\S]*?\.inkprint-view \.zss-segmented button\.is-active,[\s\S]*?\{[^}]*background:\s*var\(--zss-glass-control\);[^}]*color:\s*var\(--zss-text\);/s,
    );
    expect(styles).not.toMatch(
      /\.zss-segmented button\.is-active\s*\{[^}]*background:\s*var\(--zss-accent\);/s,
    );
  });
});
