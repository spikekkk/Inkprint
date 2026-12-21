import { describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS } from "../src/settings/defaults";
import { AppShell, type AppShellServices } from "../src/ui/AppShell";

describe("AppShell mobile controls", () => {
  it("renders one create action while navigation stays in the drawer", () => {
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

    expect(host.querySelector(".zss-mobile-dock")).toBeNull();
    expect(
      host.querySelector<HTMLButtonElement>(".zss-mobile-create")?.getAttribute(
        "aria-label",
      ),
    ).toBe("回到今天并开始记录");
    expect(host.querySelector(".zss-mobile-header")).toBeNull();
    expect(
      host.querySelectorAll(".zss-mobile-drawer .zss-nav-item"),
    ).toHaveLength(6);
    expect(
      host.querySelector(".zss-mobile-drawer .zss-sidebar-stats"),
    ).not.toBeNull();

    shell.setPage("tasks");
    expect(onPageChange).toHaveBeenLastCalledWith("tasks");
    const tasks = host.querySelector<HTMLButtonElement>(
      '.zss-mobile-drawer [data-zss-nav="tasks"]',
    );
    expect(tasks?.classList.contains("is-active")).toBe(true);
    expect(tasks?.getAttribute("aria-current")).toBe("page");
    shell.dispose();
  });
});
