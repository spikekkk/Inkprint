import { afterEach, describe, expect, it, vi } from "vitest";
import { Platform } from "obsidian";
import { MobileNavbarController } from "../src/ui/MobileNavbarController";

describe("MobileNavbarController", () => {
  afterEach(() => {
    (Platform as { isMobile: boolean }).isMobile = false;
    document.body.replaceChildren();
    document.body.className = "";
  });

  it("integrates Inkprint into Obsidian's native mobile action bar", () => {
    (Platform as { isMobile: boolean }).isMobile = true;
    const navbar = document.body.createDiv({
      cls: "mobile-navbar is-floating-nav",
    });
    const actions = navbar.createDiv({ cls: "mobile-navbar-actions" });
    const back = actions.createEl("button", {
      cls: "mobile-navbar-action mobile-navbar-action-back",
    });
    const quickSwitcher = actions.createEl("button", {
      cls: "mobile-navbar-action mobile-navbar-action-quick-switcher",
    });
    const tabs = actions.createEl("button", {
      cls: "mobile-navbar-action mobile-navbar-action-tabs",
    });
    const nativeMenu = actions.createEl("button", {
      cls: "mobile-navbar-action mobile-navbar-action-menu",
    });
    const createButton = document.body.createEl("button", {
      cls: "zss-mobile-create",
    });
    const height = 58;
    const top = window.innerHeight - 100;
    const rect = {
      x: 8,
      y: top,
      top,
      left: 8,
      right: 328,
      bottom: top + height,
      width: 320,
      height,
      toJSON: () => ({}),
    } as DOMRect;
    navbar.getBoundingClientRect = () => rect;
    const toggleSidebar = vi.fn();
    const openComposer = vi.fn();
    const workspace = {
      on: vi.fn(() => ({})),
      offref: vi.fn(),
    };
    const controller = new MobileNavbarController({
      workspace: workspace as never,
      isActive: () => true,
      isComposerOpen: () => false,
      isGlassReduced: () => false,
      toggleSidebar,
      openComposer,
      getCreateButton: () => createButton,
    });

    controller.start();

    expect(document.body.classList.contains("inkprint-mobile-navbar-active")).toBe(true);
    expect(document.body.classList.contains("inkprint-mobile-navbar-floating")).toBe(true);
    expect(navbar.classList.contains("inkprint-mobile-navbar-compact")).toBe(true);
    expect(back.classList.contains("inkprint-mobile-navbar-hidden")).toBe(true);
    expect(quickSwitcher.classList.contains("inkprint-mobile-navbar-hidden")).toBe(false);
    expect(tabs.classList.contains("inkprint-mobile-navbar-hidden")).toBe(false);
    expect(nativeMenu.classList.contains("inkprint-mobile-navbar-hidden")).toBe(false);

    const injected = actions.querySelector<HTMLButtonElement>(
      ".inkprint-mobile-navbar-sidebar-action",
    );
    expect(injected).not.toBeNull();
    expect(injected?.nextElementSibling).toBe(quickSwitcher);
    expect(injected?.getAttribute("aria-label")).toBe("打开 Inkprint 菜单");
    expect(navbar.style.getPropertyValue("--inkprint-navbar-reserved-right")).toBe("70px");
    expect(createButton.style.getPropertyValue("--zss-mobile-create-right")).toBe("8px");
    expect(createButton.style.getPropertyValue("--zss-mobile-create-bottom")).not.toBe("");
    expect(workspace.on).toHaveBeenCalledWith("active-leaf-change", expect.any(Function));

    injected?.click();
    expect(toggleSidebar).toHaveBeenCalledOnce();

    controller.stop();
    expect(document.body.classList.contains("inkprint-mobile-navbar-active")).toBe(false);
    expect(navbar.classList.contains("inkprint-mobile-navbar-compact")).toBe(false);
    expect(back.classList.contains("inkprint-mobile-navbar-hidden")).toBe(false);
    expect(actions.querySelector(".inkprint-mobile-navbar-sidebar-action")).toBeNull();
    expect(createButton.style.getPropertyValue("--zss-mobile-create-bottom")).toBe("");
    expect(workspace.offref).toHaveBeenCalledTimes(2);
  });

  it("cleans up when Inkprint is no longer the active view", () => {
    (Platform as { isMobile: boolean }).isMobile = true;
    const navbar = document.body.createDiv({ cls: "mobile-navbar" });
    const back = navbar.createEl("button", {
      cls: "mobile-navbar-action-back",
    });
    const createButton = document.body.createEl("button", {
      cls: "zss-mobile-create",
    });
    let active = true;
    const controller = new MobileNavbarController({
      isActive: () => active,
      isComposerOpen: () => false,
      isGlassReduced: () => false,
      toggleSidebar: vi.fn(),
      openComposer: vi.fn(),
      getCreateButton: () => createButton,
    });

    controller.start();
    expect(navbar.classList.contains("inkprint-mobile-navbar-compact")).toBe(true);
    active = false;
    controller.sync();
    expect(navbar.classList.contains("inkprint-mobile-navbar-compact")).toBe(false);
    expect(back.classList.contains("inkprint-mobile-navbar-hidden")).toBe(false);
    controller.stop();
  });
});
