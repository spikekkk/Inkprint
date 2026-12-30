import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

describe("composer mobile toolbar layout", () => {
  it("bounds the desktop quick-capture editor and scrolls long drafts internally", () => {
    const desktopEditor =
      styles.match(/\.zss-composer-editor-host\s*\{([^}]*)\}/s)?.[1] ?? "";

    expect(desktopEditor).toContain("max-height: 320px;");
    expect(desktopEditor).toContain("overflow-y: auto;");
    expect(desktopEditor).toContain("overscroll-behavior: contain;");
  });

  it("lets the send button size to its label instead of a fixed width", () => {
    expect(styles).toMatch(
      /\.zss-send-button\s*\{[^}]*min-width:\s*0;[^}]*width:\s*max-content;/s,
    );
    expect(styles).toMatch(
      /@media \(max-width: 700px\)[\s\S]*?\.zss-send-button\s*\{[^}]*min-width:\s*0;[^}]*width:\s*max-content;/,
    );
  });

  it("gives the tool group the remaining toolbar width", () => {
    expect(styles).toMatch(
      /\.zss-composer-tools\s*\{[^}]*flex:\s*1 1 auto;/s,
    );
  });

  it("reveals the mobile composer from its keyboard-docked position", () => {
    const layer =
      styles.match(/\.zss-mobile-composer-layer\s*\{([^}]*)\}/s)?.[1] ?? "";
    const panel =
      styles.match(/\.zss-mobile-composer-panel\s*\{([^}]*)\}/s)?.[1] ?? "";
    const openPanel =
      styles.match(
        /\.zss-mobile-composer-layer\.is-open \.zss-mobile-composer-panel\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const openBackdrop =
      styles.match(
        /\.zss-mobile-composer-layer\.is-open \.zss-mobile-composer-backdrop\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const editor =
      styles.match(
        /\.zss-mobile-composer-panel \.zss-composer-editor-host\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const bar =
      styles.match(
        /\.zss-mobile-composer-panel \.zss-composer-bar\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const tools =
      styles.match(
        /\.zss-mobile-composer-panel \.zss-composer \.zss-composer-tools\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const tagRow =
      styles.match(
        /\.zss-mobile-composer-panel \.zss-composer-tag-row\s*\{([^}]*)\}/s,
      )?.[1] ?? "";
    const openTagRow =
      styles.match(
        /\.zss-mobile-composer-panel \.zss-composer\.is-mobile-tags-open \.zss-composer-tag-row\s*\{([^}]*)\}/s,
      )?.[1] ?? "";

    expect(layer).toContain("position: fixed;");
    expect(layer).toContain("--zss-mobile-viewport-height");
    expect(panel).toContain("overflow: hidden;");
    expect(panel).toContain("border-radius: 24px 24px 0 0;");
    expect(panel).toContain("opacity: 0;");
    expect(panel).toContain("transform: translate3d(0, calc(100% + 20px), 0);");
    expect(panel).toContain("240ms cubic-bezier(0.32, 0.72, 0, 1)");
    expect(openPanel).toContain("opacity: 1;");
    expect(openPanel).toContain("transform: translate3d(0, 0, 0);");
    expect(openPanel).toContain("280ms cubic-bezier(0.28, 0.05, 0.2, 1)");
    expect(openBackdrop).toContain(
      "280ms cubic-bezier(0.28, 0.05, 0.2, 1)",
    );
    expect(styles).toMatch(
      /\.zss-mobile-composer-layer\.is-open \.zss-mobile-composer-panel\s*\{[^}]*transform:\s*translate3d\(0, 0, 0\);/s,
    );
    expect(styles).not.toContain(".zss-mobile-composer-origin");
    expect(styles).not.toContain(".zss-mobile-composer-surface");
    expect(editor).toContain("min-height: 100px;");
    expect(editor).toContain("background: var(--background-secondary);");
    expect(bar).toContain("max-height: 48px;");
    expect(tools).toContain("max-height: none;");
    expect(tools).toContain("visibility: visible;");
    expect(tagRow).toContain("display: none;");
    expect(openTagRow).toContain("display: flex;");
    expect(openTagRow).toContain("max-height: 32px;");
    expect(styles).toMatch(
      /\.zss-mobile-composer-panel button\.zss-composer-tag\s*\{[^}]*min-height:\s*28px;/s,
    );
    expect(styles).toMatch(
      /\.zss-mobile-composer-panel button\.zss-send-button,[\s\S]*?\{[^}]*width:\s*58px;[^}]*height:\s*44px;[^}]*border-radius:\s*22px;/s,
    );
    expect(styles).toMatch(
      /\.zss-mobile-composer-panel button\.zss-send-button::before\s*\{[^}]*width:\s*58px;[^}]*height:\s*36px;[^}]*border-radius:\s*18px;/s,
    );
    expect(editor).toContain("border-radius: 16px;");
  });

  it("aligns the mobile drawer below Obsidian's native header", () => {
    expect(styles).not.toContain(".zss-mobile-header");
    const drawer =
      styles.match(/\.zss-mobile-drawer\s*\{([^}]*)\}/s)?.[1] ?? "";
    expect(drawer).toContain("--zss-mobile-chrome-top");
    expect(drawer).toContain("background: var(--background-secondary);");
    expect(drawer).toContain("backdrop-filter: none;");
    expect(styles).toMatch(
      /@media \(max-width: 700px\)[\s\S]*?\.zss-page-heading h1\s*\{[^}]*display:\s*none;/,
    );
    expect(styles).toMatch(
      /\.zss-entry button\.zss-entry-action\s*\{[^}]*background:\s*transparent;[^}]*box-shadow:\s*none;/s,
    );
    expect(styles).toMatch(
      /button\.zss-calendar-pull\s*\{[^}]*touch-action:\s*none;[^}]*--zss-calendar-pull-offset/s,
    );
    expect(styles).toMatch(
      /button\.zss-calendar-pull\s*\{[^}]*min-height:\s*44px;/s,
    );
    expect(styles).toMatch(
      /\.zss-entry button\.zss-entry-action\s*\{[^}]*min-height:\s*44px;/s,
    );
  });
});
