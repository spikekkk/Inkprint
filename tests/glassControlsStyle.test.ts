import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

describe("Craft content and Liquid Glass control layers", () => {
  it("defines theme-aware translucent surface tokens", () => {
    expect(styles).toMatch(
      /--zss-glass-filter:\s*blur\(24px\)\s+saturate\(1\.45\)/,
    );
    expect(styles).toMatch(
      /\.theme-dark\s+\.inkprint-view\s*\{[^}]*--zss-glass-fill:\s*color-mix\([^;]+transparent\)/s,
    );
    expect(styles).toMatch(
      /\.theme-light\s+\.inkprint-view\s*\{[^}]*--zss-glass-highlight:\s*rgb\(255 255 255 \/ 58%\)/s,
    );
  });

  it("turns the journal composer into a solid paper surface with progressive controls", () => {
    const composer =
      styles.match(
        /\.zss-page\[data-zss-page="journal"\]\s+\.zss-composer\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const tagRow = styles.match(/\.zss-composer-tag-row\s*\{([^}]*)\}/s)?.[1] ?? "";
    const tools = styles.match(/\.zss-composer-tools\s*\{([^}]*)\}/s)?.[1] ?? "";

    expect(composer).toContain("border-radius: 22px;");
    expect(composer).toContain("backdrop-filter: none;");
    expect(tagRow).toContain("max-height: 0;");
    expect(tagRow).toContain("visibility: hidden;");
    expect(tools).toContain("max-height: 0;");
    expect(tools).toContain("visibility: hidden;");
    expect(styles).toMatch(
      /\.zss-composer:focus-within\s+\.zss-composer-tag-row,[\s\S]*?\.zss-composer:not\(\[data-empty\]\)\s+\.zss-composer-tag-row\s*\{[^}]*max-height:\s*52px;[^}]*visibility:\s*visible;/s,
    );
    expect(styles).toMatch(
      /\.zss-composer:focus-within\s+\.zss-composer-tools,[\s\S]*?\.zss-composer:not\(\[data-empty\]\)\s+\.zss-composer-tools\s*\{[^}]*max-height:\s*48px;[^}]*visibility:\s*visible;/s,
    );
  });

  it("renders journal entries as neutral paper cards instead of a rainbow stream", () => {
    const entry = styles.match(/\.zss-entry\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(entry).toContain("border-radius: 18px;");
    expect(entry).toContain("background: var(--background-primary-alt);");
    expect(entry).not.toContain("backdrop-filter");
    expect(styles).not.toContain("--zss-entry-color");
    expect(styles).not.toMatch(/\.zss-entry:nth-child\(/);
    expect(styles).not.toMatch(/button\.zss-composer-tag:nth-child\(/);
    expect(styles).toMatch(/\.zss-entry::before\s*\{[^}]*display:\s*none;/s);
    expect(styles).toMatch(/\.zss-entry::after\s*\{[^}]*display:\s*none;/s);
  });

  it("keeps decorative accent washes out of page and content backgrounds", () => {
    const app = styles.match(/\.zss-app\s*\{([^}]*)\}/s)?.[1] ?? "";
    const calendar =
      styles.match(/\.zss-calendar-card\s*\{([^}]*)\}/s)?.[1] ?? "";
    const futureTaskModal =
      styles.match(/\.inkprint-future-task-modal\s*\{([^}]*)\}/s)?.[1] ?? "";

    expect(app).toContain("background: var(--background-primary);");
    expect(app).not.toContain("radial-gradient");
    expect(calendar).toContain("background: var(--background-primary-alt);");
    expect(calendar).not.toContain("linear-gradient");
    expect(styles).toMatch(
      /\.zss-task-overview\s*\{[^}]*background: var\(--background-primary-alt\);/s,
    );
    expect(futureTaskModal).toContain("background: var(--background-primary-alt);");
    expect(futureTaskModal).not.toContain("radial-gradient");
  });

  it("reuses Obsidian's native mobile navbar with one separate create action", () => {
    expect(styles).not.toContain(".zss-mobile-dock");
    expect(styles).toMatch(
      /body\.inkprint-mobile-navbar-active\s+\.mobile-navbar\.inkprint-mobile-navbar-compact\s*\{[^}]*backdrop-filter:\s*blur\(24px\)\s+saturate\(1\.4\);/s,
    );
    expect(styles).toMatch(
      /\.zss-mobile-create\s*\{[^}]*position:\s*fixed;[^}]*border-radius:\s*50%;[^}]*background-image:\s*var\(--zss-glass-action-sheen\);/s,
    );
  });

  it("keeps the desktop save action flat and visually consistent with primary buttons", () => {
    const send =
      styles.match(
        /\.inkprint-view \.zss-app button\.zss-send-button\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const disabled =
      styles.match(
        /\.inkprint-view \.zss-app button\.zss-send-button:disabled\s*\{([^}]*)\}/s,
      )?.[1] ?? "";

    expect(send).toContain("border-radius: 10px;");
    expect(send).toContain("background: var(--interactive-accent);");
    expect(send).toContain("background-image: none;");
    expect(send).toContain("box-shadow: none;");
    expect(send).toContain("backdrop-filter: none;");
    expect(disabled).toContain("border-color: transparent;");
    expect(disabled).toContain("box-shadow: none;");
  });

  it("can disable the glass treatment through user and system preferences", () => {
    expect(styles).toMatch(
      /@media \(prefers-reduced-transparency: reduce\)\s*\{\s*\.inkprint-view\s*\{[^}]*--zss-glass-filter:\s*none;/s,
    );
    expect(styles).toMatch(
      /\.zss-app\.is-reduce-transparency\s*\{[^}]*--zss-glass-filter:\s*none;/s,
    );
    expect(styles).toMatch(
      /body\.inkprint-mobile-navbar-active\s+\.mobile-navbar\.inkprint-mobile-navbar-compact\s*\{[^}]*background:\s*var\(--background-secondary\);[^}]*backdrop-filter:\s*none;/s,
    );
    expect(styles).toMatch(
      /\.zss-mobile-create\s*\{[^}]*background-image:\s*none;[^}]*backdrop-filter:\s*none;/s,
    );
    expect(styles).toMatch(/@media \(prefers-contrast: more\)\s*\{/);
    expect(styles).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?button\.zss-tool-button:active:not\(:disabled\),[\s\S]*?transform:\s*none;/s,
    );
  });
});
