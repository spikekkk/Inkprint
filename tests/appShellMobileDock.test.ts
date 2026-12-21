import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/settings/defaults";
import { AppShell, type AppShellServices } from "../src/ui/AppShell";

describe("AppShell mobile dock", () => {
  it("provides four primary destinations and one create action", () => {
    const host = document.createElement("div");
    const shell = new AppShell({
      app: {} as never,
      vault: {
        getFiles: () => [],
      } as never,
      container: host,
      settings: DEFAULT_SETTINGS,
      services: {
        dailyIndex: {
          snapshot: vi.fn(async () => ({
            records: [],
            entries: [],
            checkboxes: [],
            stats: [],
            futureByDate: new Map(),
          })),
        },
        stats: { load: vi.fn(async () => []) },
      } as unknown as AppShellServices,
    });

    shell.mount();

    const items = Array.from(
      host.querySelectorAll<HTMLButtonElement>(".zss-mobile-dock-item"),
    );
    expect(items.map((item) => item.textContent)).toEqual([
      "今日",
      "待办",
      "统计",
      "文件",
    ]);
    expect(items[0].classList.contains("is-active")).toBe(true);
    expect(
      host.querySelector<HTMLButtonElement>(".zss-mobile-create")?.getAttribute(
        "aria-label",
      ),
    ).toBe("回到今天并开始记录");
    expect(
      host.querySelector<HTMLButtonElement>(".zss-mobile-header .zss-icon-button:last-child")
        ?.getAttribute("aria-label"),
    ).toBe("全局搜索");

    items[1].click();
    expect(items[1].classList.contains("is-active")).toBe(true);
    expect(items[0].classList.contains("is-active")).toBe(false);
    expect(items[1].getAttribute("aria-current")).toBe("page");
    shell.dispose();
  });
});
