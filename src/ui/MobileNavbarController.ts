import { Platform, setIcon, type EventRef, type Workspace } from "obsidian";
import { t } from "../i18n";

const HIDDEN_NATIVE_SELECTORS = [
  ".mobile-navbar-action-back",
  ".mobile-navbar-action-forward",
  ".mobile-navbar-action-new-tab",
];

const RETAINED_NATIVE_SELECTORS = [
  ".mobile-navbar-action-quick-switcher",
  ".mobile-navbar-action-tabs",
  ".mobile-navbar-action-menu",
];

const CREATE_BUTTON_SIZE = 54;
const CREATE_BUTTON_GAP = 8;
const FALLBACK_EDGE_INSET = 8;
const MAX_EDGE_INSET = 72;

export interface MobileNavbarControllerOptions {
  workspace?: Workspace;
  isActive(): boolean;
  isComposerOpen(): boolean;
  isGlassReduced(): boolean;
  toggleSidebar(): void;
  openComposer(): void;
  getCreateButton(): HTMLButtonElement | null;
}

export class MobileNavbarController {
  private started = false;
  private navbarEl: HTMLElement | null = null;
  private sidebarButtonEl: HTMLButtonElement | null = null;
  private workspaceRefs: EventRef[] = [];
  private retryTimers = new Set<number>();
  private stableFloatingBottom = 64;
  private stableFixedBottom = 72;

  constructor(private readonly options: MobileNavbarControllerOptions) {}

  start(): void {
    if (this.started || !Platform.isMobile) return;
    this.started = true;
    window.addEventListener("resize", this.handleViewportChange);
    window.addEventListener("orientationchange", this.handleViewportChange);
    this.bindWorkspace();
    this.sync();
    for (const delay of [80, 220, 520, 1000]) {
      const timer = window.setTimeout(() => {
        this.retryTimers.delete(timer);
        this.sync();
      }, delay);
      this.retryTimers.add(timer);
    }
  }

  stop(): void {
    if (!this.started) return;
    this.started = false;
    window.removeEventListener("resize", this.handleViewportChange);
    window.removeEventListener("orientationchange", this.handleViewportChange);
    for (const timer of this.retryTimers) window.clearTimeout(timer);
    this.retryTimers.clear();
    const workspace = this.options.workspace;
    for (const ref of this.workspaceRefs) workspace?.offref(ref);
    this.workspaceRefs = [];
    this.cleanup();
  }

  sync(): void {
    if (!this.started) return;
    if (!this.options.isActive()) {
      this.cleanup();
      return;
    }
    const navbar = document.querySelector<HTMLElement>(".mobile-navbar");
    if (!navbar) {
      this.cleanup();
      return;
    }
    if (this.navbarEl && this.navbarEl !== navbar) this.cleanup();
    this.navbarEl = navbar;
    const floating =
      document.body.classList.contains("is-floating-nav") ||
      navbar.classList.contains("is-floating-nav");
    document.body.classList.add("inkprint-mobile-navbar-active");
    document.body.classList.toggle("inkprint-mobile-navbar-floating", floating);
    navbar.classList.add("inkprint-mobile-navbar-compact");
    navbar.classList.toggle(
      "inkprint-navbar-reduced-glass",
      this.options.isGlassReduced(),
    );
    this.hideNativeActions(navbar);
    this.syncSidebarAction(navbar);
    this.syncCreateButton(navbar, floating);
  }

  private bindWorkspace(): void {
    const workspace = this.options.workspace;
    if (!workspace?.on || !workspace.offref) return;
    this.workspaceRefs.push(
      workspace.on("active-leaf-change", this.handleWorkspaceChange),
      workspace.on("layout-change", this.handleWorkspaceChange),
    );
  }

  private hideNativeActions(navbar: HTMLElement): void {
    for (const selector of HIDDEN_NATIVE_SELECTORS) {
      navbar
        .querySelector<HTMLElement>(selector)
        ?.classList.add("inkprint-mobile-navbar-hidden");
    }
  }

  private syncSidebarAction(navbar: HTMLElement): void {
    const actions =
      navbar.querySelector<HTMLElement>(".mobile-navbar-actions") ?? navbar;
    if (!this.sidebarButtonEl || !this.sidebarButtonEl.isConnected) {
      this.sidebarButtonEl?.removeEventListener("click", this.handleSidebarClick);
      this.sidebarButtonEl = actions.createEl("button", {
        cls: "mobile-navbar-action clickable-icon inkprint-mobile-navbar-sidebar-action",
        attr: {
          type: "button",
          title: t("sidebar.menu"),
          "aria-label": t("sidebar.menu"),
        },
      });
      setIcon(this.sidebarButtonEl, "panel-left-open");
      this.sidebarButtonEl.addEventListener("click", this.handleSidebarClick);
    }
    const retained = RETAINED_NATIVE_SELECTORS.map((selector) =>
      navbar.querySelector<HTMLElement>(selector),
    ).find(
      (element): element is HTMLElement =>
        element !== null && actions.contains(element),
    );
    if (retained) actions.insertBefore(this.sidebarButtonEl, retained);
    else if (actions.firstChild !== this.sidebarButtonEl) {
      actions.insertBefore(this.sidebarButtonEl, actions.firstChild);
    }
    document
      .querySelectorAll<HTMLElement>(".inkprint-mobile-navbar-sidebar-action")
      .forEach((element) => {
        if (element !== this.sidebarButtonEl) element.remove();
      });
  }

  private syncCreateButton(navbar: HTMLElement, floating: boolean): void {
    const button = this.options.getCreateButton();
    if (!button) return;
    const hidden = this.options.isComposerOpen();
    button.classList.toggle("is-hidden", hidden);
    button.setAttribute("aria-hidden", hidden ? "true" : "false");
    const rect = navbar.getBoundingClientRect();
    const navbarUsable =
      rect.width > 0 &&
      rect.height > 0 &&
      rect.top > window.innerHeight * 0.55 &&
      rect.bottom <= window.innerHeight + 24;
    if (navbarUsable) {
      const bottom = floating
        ? Math.round(
            window.innerHeight -
              (rect.top + rect.height / 2) -
              CREATE_BUTTON_SIZE / 2,
          )
        : Math.round(window.innerHeight - rect.top + CREATE_BUTTON_GAP);
      if (bottom >= FALLBACK_EDGE_INSET && bottom <= window.innerHeight / 2) {
        if (floating) this.stableFloatingBottom = bottom;
        else this.stableFixedBottom = bottom;
      }
      const right = this.measureRightInset();
      button.style.setProperty("--zss-mobile-create-right", `${right}px`);
      button.style.setProperty(
        "--zss-mobile-create-bottom",
        `${floating ? this.stableFloatingBottom : this.stableFixedBottom}px`,
      );
    }
    if (floating) {
      const left = this.measureLeftInset();
      const right = this.measureRightInset();
      navbar.style.setProperty("--inkprint-navbar-edge-left", `${left}px`);
      navbar.style.setProperty(
        "--inkprint-navbar-reserved-right",
        `${right + CREATE_BUTTON_SIZE + CREATE_BUTTON_GAP}px`,
      );
    } else {
      navbar.style.removeProperty("--inkprint-navbar-edge-left");
      navbar.style.removeProperty("--inkprint-navbar-reserved-right");
    }
  }

  private measureRightInset(): number {
    const actions = document.querySelector<HTMLElement>(
      ".workspace-leaf.mod-active .view-header .view-actions, .mod-active .view-header .view-actions, .view-header .view-actions",
    );
    const rect = actions?.getBoundingClientRect();
    if (
      rect &&
      rect.width > 0 &&
      rect.height > 0 &&
      rect.top >= -24 &&
      rect.top < window.innerHeight / 2 &&
      rect.right <= window.innerWidth
    ) {
      const inset = Math.round(window.innerWidth - rect.right);
      if (inset >= FALLBACK_EDGE_INSET && inset <= MAX_EDGE_INSET) return inset;
    }
    return FALLBACK_EDGE_INSET;
  }

  private measureLeftInset(): number {
    const nav = document.querySelector<HTMLElement>(
      ".workspace-leaf.mod-active .view-header .view-header-nav-buttons, .mod-active .view-header .view-header-nav-buttons",
    );
    const rect = nav?.getBoundingClientRect();
    if (
      rect &&
      rect.width > 0 &&
      rect.height > 0 &&
      rect.left >= 0 &&
      rect.left <= MAX_EDGE_INSET
    ) {
      return Math.max(FALLBACK_EDGE_INSET, Math.round(rect.left));
    }
    return FALLBACK_EDGE_INSET;
  }

  private cleanup(): void {
    document.body.classList.remove(
      "inkprint-mobile-navbar-active",
      "inkprint-mobile-navbar-floating",
    );
    const navbar = this.navbarEl;
    if (navbar) {
      navbar.classList.remove(
        "inkprint-mobile-navbar-compact",
        "inkprint-navbar-reduced-glass",
      );
      navbar.style.removeProperty("--inkprint-navbar-edge-left");
      navbar.style.removeProperty("--inkprint-navbar-reserved-right");
      for (const selector of HIDDEN_NATIVE_SELECTORS) {
        navbar
          .querySelector<HTMLElement>(selector)
          ?.classList.remove("inkprint-mobile-navbar-hidden");
      }
    }
    this.sidebarButtonEl?.removeEventListener("click", this.handleSidebarClick);
    this.sidebarButtonEl?.remove();
    this.sidebarButtonEl = null;
    const button = this.options.getCreateButton();
    if (button) {
      button.classList.remove("is-hidden");
      button.removeAttribute("aria-hidden");
      button.style.removeProperty("--zss-mobile-create-right");
      button.style.removeProperty("--zss-mobile-create-bottom");
    }
    this.navbarEl = null;
  }

  private readonly handleWorkspaceChange = (): void => {
    this.sync();
  };

  private readonly handleViewportChange = (): void => {
    this.sync();
  };

  private readonly handleSidebarClick = (event: MouseEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    this.options.toggleSidebar();
  };
}
