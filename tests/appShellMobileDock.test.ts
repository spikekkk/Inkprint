import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/settings/defaults";
import { AppShell, type AppShellServices } from "../src/ui/AppShell";

describe("AppShell mobile dock", () => {
  it("provides four primary destinations and one create action", () => {
    const host = document.createElement("div");
    const onPageChange = vi.fn();
    const shell = new AppShell({
      app: {} as never,
      vault: {
        getFiles: () => [],
      } as never,
      container: host,
      settings: DEFAULT_SETTINGS,
      onPageChange,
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
    expect(onPageChange).toHaveBeenLastCalledWith("journal");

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
    expect(items.map((item) => item.getAttribute("aria-label"))).toEqual([
      "今日",
      "待办",
      "统计",
      "文件",
    ]);
    expect(host.querySelector(".zss-mobile-header")).toBeNull();
    expect(
      host.querySelectorAll(".zss-mobile-drawer .zss-nav-item"),
    ).toHaveLength(6);
    expect(
      host.querySelector(".zss-mobile-drawer .zss-sidebar-stats"),
    ).not.toBeNull();

    items[1].click();
    expect(onPageChange).toHaveBeenLastCalledWith("tasks");
    expect(items[1].classList.contains("is-active")).toBe(true);
    expect(items[0].classList.contains("is-active")).toBe(false);
    expect(items[1].getAttribute("aria-current")).toBe("page");
    shell.dispose();
  });
});
