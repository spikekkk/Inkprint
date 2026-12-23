import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

describe("desktop selection surfaces", () => {
  it("uses neutral translucent elevation instead of colored blocks", () => {
    expect(styles).toMatch(
      /\.inkprint-view button\.zss-nav-item\.is-active\s*\{[^}]*background:\s*var\(--zss-glass-control\);[^}]*color:\s*var\(--zss-text\);/s,
    );
    expect(styles).toMatch(
      /\.inkprint-view \.zss-task-range button\.is-active,[\s\S]*?\.inkprint-view \.zss-segmented button\.is-active,[\s\S]*?\{[^}]*background:\s*var\(--zss-glass-control\);[^}]*color:\s*var\(--zss-text\);/s,
    );
    expect(styles).not.toMatch(
      /\.zss-segmented button\.is-active\s*\{[^}]*background:\s*var\(--zss-accent\);/s,
    );
  });
});
