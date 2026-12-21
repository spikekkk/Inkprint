import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { AppShell } from "../src/ui/AppShell";
import { TaskPage } from "../src/ui/TaskPage";

const styles = readFileSync(resolve(process.cwd(), "styles.css"), "utf8");

describe("task workspace", () => {
  it("omits empty groups when only one kind of task exists", async () => {
    const host = document.createElement("div");
    const shell = {
      options: {
        services: {
          checkboxes: {
            listSources: vi.fn(async () => [
              {
                lineIndex: 0,
                checked: false,
                text: "整理书桌",
                date: "2026-11-20",
                filePath: "Daily/2026-11-20.md",
              },
            ]),
          },
        },
        settings: { weekStartsOn: "monday" },
      },
    } as unknown as AppShell;

    const page = new TaskPage(shell);
    await page.render(host);

    expect(host.querySelectorAll(".zss-task-group")).toHaveLength(1);
    expect(host.querySelector(".zss-task-group-empty")).toBeNull();
    expect(host.querySelector(".zss-task-row input")).not.toBeNull();
  });

  it("uses paper task rows and one clear progress surface", () => {
    const rowRules = [...styles.matchAll(/\.zss-task-row\s*\{([^}]*)\}/gs)].map(
      (match) => match[1],
    );
    const overviewRules = [
      ...styles.matchAll(/\.zss-task-overview\s*\{([^}]*)\}/gs),
    ].map((match) => match[1]);

    expect(rowRules.some((rule) => rule.includes("border-radius: 16px;"))).toBe(true);
    expect(rowRules.some((rule) => rule.includes("min-height: 64px;"))).toBe(true);
    expect(
      overviewRules.some((rule) => rule.includes("border-radius: 22px;")),
    ).toBe(true);
    expect(styles).toMatch(
      /\.zss-task-row input:checked::after\s*\{[^}]*transform:\s*rotate\(45deg\);/s,
    );
  });

  it("lays out the future-task modal as a real seven-column calendar", () => {
    expect(styles).toMatch(
      /\.inkprint-future-task-modal\s*\{[^}]*width:\s*min\(520px,\s*calc\(100vw - 24px\)\);[^}]*border-radius:\s*24px;/s,
    );
    expect(styles).toMatch(
      /\.zss-future-task-calendar\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(7,\s*minmax\(0,\s*1fr\)\);/s,
    );
    expect(styles).toMatch(
      /\.zss-future-task-calendar-host\s*\{[^}]*width:\s*100%;[^}]*max-width:\s*none;[^}]*margin:\s*0;/s,
    );
    expect(styles).toMatch(
      /\.zss-future-task-day\[data-today\]\s*\{[^}]*color:\s*var\(--text-accent\);/s,
    );
    expect(styles).toMatch(
      /\.zss-future-task-day:disabled\s*\{[^}]*opacity:\s*0\.24;/s,
    );
  });
});
