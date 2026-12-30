import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "s").exec(styles);
  return match?.[1] ?? "";
}

describe("desktop workspace layout", () => {
  it("centers the sidebar and journal column as one bounded workspace", () => {
    const body = ruleBody(".zss-body");

    expect(body).toMatch(/width:\s*min\(100%,\s*1120px\);/s);
    expect(body).toMatch(/margin-inline:\s*auto;/s);
  });

  it("restores the full-width centered canvas when the sidebar collapses", () => {
    const collapsed = ruleBody(".zss-app.is-sidebar-collapsed .zss-body");

    expect(collapsed).toMatch(/width:\s*100%;/s);
    expect(collapsed).toMatch(/grid-template-columns:\s*0 minmax\(0, 1fr\);/s);
  });

  it("uses the sidebar divider without a detached floating shadow", () => {
    const sidebar = ruleBody(".zss-sidebar");

    expect(sidebar).toMatch(/box-shadow:\s*none;/s);
  });

  it("uses the page canvas instead of a tinted sidebar surface", () => {
    const sidebar = ruleBody(".zss-sidebar");

    expect(sidebar).toMatch(/background:\s*var\(--background-primary\);/s);
    expect(sidebar).toMatch(/backdrop-filter:\s*none;/s);
    expect(sidebar).toMatch(/-webkit-backdrop-filter:\s*none;/s);
  });

  it("keeps the page canvas when transparency is reduced", () => {
    expect(styles).toMatch(
      /@media \(prefers-reduced-transparency: reduce\)[\s\S]*?\.zss-sidebar\s*\{[^}]*background:\s*var\(--background-primary\);/s,
    );
    expect(styles).toMatch(
      /\.zss-app\.is-reduce-transparency \.zss-sidebar\s*\{[^}]*background:\s*var\(--background-primary\);/s,
    );
  });
});
