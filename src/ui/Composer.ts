import { Menu, Notice, Platform, setIcon } from "obsidian";
import { t } from "../i18n";
import type { ComposerDraftStore } from "../services/ComposerDraftStore";
import { ComposerEditor } from "./ComposerEditor";
import { getTaskInsertion } from "./composerTasks";

export interface ComposerOptions {
  tags: readonly string[];
  onSave(body: string): Promise<void>;
  onUpdate(entryId: string, body: string): Promise<void>;
  onOpenRelations(): void;
  onOpenFutureTask(): void;
  onCreateLongform(body: string): void;
  onInsertAttachment(file: File): Promise<string>;
  resolveImage?: (path: string) => string | null;
  drafts?: ComposerDraftStore;
}

const MOBILE_COMPOSER_REVEAL_DELAY_MS = 120;
const MOBILE_COMPOSER_REVEAL_TRACK_MS = 180;
const MOBILE_COMPOSER_CLOSE_FALLBACK_MS = 340;

export class Composer {
  readonly el: HTMLElement;
  private readonly editor: ComposerEditor;
  private readonly saveButton: HTMLButtonElement;
  private readonly cancelEditButton: HTMLButtonElement;
  private readonly saveLabel: HTMLSpanElement;
  private readonly toolbar: HTMLElement;
  private readonly toolbarButtons: HTMLButtonElement[];
  private readonly tagToolButton: HTMLButtonElement;
  private readonly overflowButton: HTMLButtonElement;
  private readonly tagButtons: HTMLButtonElement[];
  private editable = true;
  private editingEntryId: string | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastToolbarWidth = -1;
  private mobileLayer: HTMLElement | null = null;
  private mobileAppRoot: HTMLElement | null = null;
  private mobileCloseTimer: number | null = null;
  private mobileRevealTimer: number | null = null;
  private mobileRevealFrame: number | null = null;
  private mobileCloseCleanup: (() => void) | null = null;
  private mobileViewportAttached = false;
  private mobileKeyboardHeight = 0;
  private mobileBaselineHeight = 0;
  private mobileBaselineWidth = 0;
  private mobileKeyboardEpoch = 0;
  private mobileOpenEpoch = 0;
  private draftScope: string | null = null;
  private draftTimer: number | null = null;
  private saving = false;

  constructor(parent: HTMLElement, private readonly options: ComposerOptions) {
    this.el = parent.createEl("section", {
      cls: "zss-composer",
      attr: { "aria-label": t("composer.writeLabel") },
    });
    const inputArea = this.el.createDiv({ cls: "zss-composer-input-area" });
    const editorHost = inputArea.createDiv({ cls: "zss-composer-editor-host" });
    this.editor = new ComposerEditor(
      editorHost,
      t("composer.writeLabel"),
      t("composer.writePlaceholder"),
      (hasContent) => {
        this.updateAvailability(hasContent);
        this.scheduleDraftPersist();
      },
      this.options.resolveImage,
    );
    this.el.addEventListener("pointerdown", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.closest("button, input, a, [role='menu']")) return;
      this.editor.focus();
    });
    this.editor.view.contentDOM.addEventListener("keydown", (event) => {
      const composing =
        event.isComposing ||
        event.keyCode === 229 ||
        this.editor.view.composing;
      const submitModifier =
        event.key === "Enter" &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !composing;
      if (submitModifier) {
        event.preventDefault();
        event.stopPropagation();
        void this.save();
      }
    }, { capture: true });

    const tagRow = inputArea.createDiv({ cls: "zss-composer-tag-row" });
    this.tagButtons = this.options.tags.map((tag) => {
      const button = tagRow.createEl("button", {
        cls: "zss-composer-tag",
        text: `#${tag.replace(/^#+/, "")}`,
        attr: { type: "button" },
      });
      button.addEventListener("click", () => this.appendTag(tag));
      return button;
    });

    const bar = inputArea.createDiv({ cls: "zss-composer-bar" });
    const tools = bar.createDiv({ cls: "zss-composer-tools" });
    this.toolbar = tools;
    this.tagToolButton = this.createTool(tools, "hash", t("composer.tag"), () =>
      this.handleTagTool(),
    );
    this.toolbarButtons = [
      this.tagToolButton,
      this.createTool(tools, "link-2", t("composer.relate"), () =>
        this.options.onOpenRelations(),
      ),
      this.createTool(
        tools,
        "paperclip",
        t("composer.attachment"),
        () => this.chooseAttachment(),
      ),
      this.createTool(tools, "list-todo", t("composer.futureTask"), () =>
        this.options.onOpenFutureTask(),
      ),
      this.createTool(tools, "file-text", t("composer.longform"), () =>
        this.createLongform(),
      ),
    ];
    this.overflowButton = this.createTool(
      tools,
      "ellipsis",
      t("composer.more"),
      (event) => this.openToolbarOverflow(event),
    );
    this.overflowButton.hidden = true;

    const actions = bar.createDiv({ cls: "zss-composer-actions" });
    this.cancelEditButton = actions.createEl("button", {
      cls: "zss-cancel-button",
      text: t("composer.cancelEdit"),
      attr: { type: "button", "aria-label": t("composer.cancelEditAria") },
    });
    this.cancelEditButton.hidden = true;
    this.cancelEditButton.addEventListener("click", () => {
      this.cancelEdit();
      this.closeMobileSheet();
    });
    this.saveButton = actions.createEl("button", {
      cls: "zss-send-button",
      attr: {
        type: "button",
        "aria-label": this.defaultSaveLabel(),
        "aria-keyshortcuts": "Meta+Enter Control+Enter",
      },
    });
    const saveIcon = this.saveButton.createSpan({ cls: "zss-send-icon" });
    setIcon(saveIcon, "arrow-up");
    this.saveLabel = this.saveButton.createSpan({
      cls: "zss-send-label",
      text: this.defaultSaveLabel(),
    });
    this.saveButton.addEventListener("click", () => void this.save());
    this.updateAvailability(false);
    this.setupMobileSheet(parent);
    this.observeToolbar();
  }

  focus(): void {
    if (Platform.isMobile && this.mobileLayer) this.openMobileSheet();
    else this.focusSoon();
  }

  destroy(): void {
    this.flushPendingDraft();
    this.options.drafts?.flush();
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener("resize", this.scheduleToolbarRefresh);
    this.stopMobileRevealTracking();
    this.clearMobileCloseWait();
    this.detachMobileViewport();
    this.mobileLayer?.remove();
    this.mobileLayer = null;
    this.mobileAppRoot = null;
    document.body.classList.remove(
      "inkprint-mobile-composer-open",
      "inkprint-mobile-composer-revealed",
    );
    this.editor.destroy();
    this.el.remove();
  }

  clear(): void {
    this.cancelPendingDraft();
    this.cancelEdit(false);
    this.setMobileTagsOpen(false);
    this.editor.reset();
    if (this.draftScope) this.options.drafts?.delete(this.draftScope);
    this.updateAvailability(false);
  }

  insertText(text: string): void {
    this.editor.insertText(text);
  }

  insertTask(content = "", dueDate = ""): void {
    const suffix = [content.trim(), dueDate ? `@${dueDate}` : ""]
      .filter(Boolean)
      .join(" ");
    const insertion = getTaskInsertion(this.editor.value, this.editor.selectionStart);
    this.insertText(`${insertion.insert}${suffix}${suffix ? " " : ""}`);
  }

  beginEdit(entryId: string, body: string): void {
    this.flushPendingDraft();
    this.editingEntryId = entryId;
    this.setMobileTagsOpen(false);
    this.cancelEditButton.hidden = false;
    this.saveLabel.setText(t("composer.saveChanges"));
    this.saveButton.setAttribute("aria-label", t("composer.saveChanges"));
    this.editor.reset(body);
    this.editor.setPlaceholder(t("composer.editPlaceholder"));
    this.updateAvailability(this.editor.hasContent);
  }

  cancelEdit(clearEditor = true): void {
    this.editingEntryId = null;
    this.cancelEditButton.hidden = true;
    this.saveLabel.setText(this.defaultSaveLabel());
    this.saveButton.setAttribute("aria-label", this.defaultSaveLabel());
    this.editor.setPlaceholder(t("composer.writePlaceholder"));
    if (clearEditor) {
      this.restoreDraft();
    }
  }

  setDate(
    _dateText: string,
    state: "当下" | "曾经" | "未来",
    editable: boolean,
    dateKey?: string,
  ): void {
    if (this.editingEntryId) this.cancelEdit();
    if (dateKey) this.useDraftScope(`daily:${dateKey}`);
    this.editable = editable;
    this.editor.setEditable(editable);
    this.toolbarButtons.forEach((button) => {
      button.disabled = !editable;
    });
    this.overflowButton.disabled = !editable;
    this.tagButtons.forEach((button) => {
      button.disabled = !editable;
    });
    this.editor.setPlaceholder(editable
      ? t("composer.writePlaceholder")
      : state === "曾经"
        ? t("composer.pastPlaceholder")
        : t("composer.futurePlaceholder"));
    this.updateAvailability(this.editor.hasContent);
  }

  private async save(): Promise<void> {
    if (!this.editable || this.saving) return;
    const body = this.editor.value.trim();
    if (!body) {
      new Notice(t("composer.empty"));
      this.editor.focus();
      return;
    }

    this.saving = true;
    this.saveButton.disabled = true;
    try {
      const wasEditing = this.editingEntryId !== null;
      if (wasEditing && this.editingEntryId) {
        await this.options.onUpdate(this.editingEntryId, body);
      } else {
        await this.options.onSave(body);
      }
      if (wasEditing) this.cancelEdit();
      else this.clear();
      this.closeMobileSheet();
    } catch (error) {
      new Notice(error instanceof Error ? error.message : t("composer.saveFailed"));
    } finally {
      this.saving = false;
      this.updateAvailability(this.editor.hasContent);
      if (!Platform.isMobile || this.mobileLayer?.classList.contains("is-open")) {
        this.focusSoon();
      }
    }
  }

  private createTool(
    parent: HTMLElement,
    icon: string,
    label: string,
    action: (event: MouseEvent) => void | Promise<void>,
  ): HTMLButtonElement {
    const button = parent.createEl("button", {
      cls: "zss-tool-button",
      attr: { type: "button", "aria-label": label, "data-tooltip": label },
    });
    const iconEl = button.createSpan({ cls: "zss-tool-icon" });
    setIcon(iconEl, icon);
    button.createSpan({ cls: "zss-tool-label", text: label });
    button.addEventListener("click", (event) => void action(event));
    return button;
  }

  private createLongform(): void {
    const body = this.editor.value.trim();
    this.options.onCreateLongform(body);
  }

  private observeToolbar(): void {
    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        const width = entries[0]?.contentRect.width ?? 0;
        if (width === this.lastToolbarWidth) return;
        this.lastToolbarWidth = width;
        this.refreshToolbarOverflow();
      });
      this.resizeObserver.observe(this.toolbar);
    }
    window.addEventListener("resize", this.scheduleToolbarRefresh);
    this.scheduleToolbarRefresh();
  }

  private readonly scheduleToolbarRefresh = (): void => {
    window.setTimeout(() => this.refreshToolbarOverflow(), 0);
  };

  private refreshToolbarOverflow(): void {
    this.toolbarButtons.forEach((button) => {
      button.hidden = false;
    });
    this.overflowButton.hidden = true;
    if (this.toolbar.scrollWidth <= this.toolbar.clientWidth) return;

    this.overflowButton.hidden = false;
    for (let index = this.toolbarButtons.length - 1; index >= 0; index -= 1) {
      this.toolbarButtons[index].hidden = true;
      if (this.toolbar.scrollWidth <= this.toolbar.clientWidth) break;
    }
  }

  private openToolbarOverflow(event: MouseEvent): void {
    const menu = new Menu();
    this.toolbarButtons
      .filter((button) => button.hidden && !button.disabled)
      .forEach((button) => {
        menu.addItem((item) => {
          item
            .setTitle(button.getAttribute("aria-label") ?? button.textContent ?? "")
            .onClick(() => button.click());
        });
      });
    menu.showAtMouseEvent(event);
  }

  private chooseAttachment(): void {
    const fileInput = createEl("input");
    fileInput.type = "file";
    fileInput.multiple = true;
    fileInput.addEventListener("change", () => {
      const files = Array.from(fileInput.files ?? []);
      if (!files.length) return;
      void (async () => {
        const markdown: string[] = [];
        for (const file of files) {
          markdown.push(await this.options.onInsertAttachment(file));
        }
        this.insertText(markdown.join("\n"));
      })()
        .catch((error) => {
          new Notice(
            error instanceof Error
              ? error.message
              : t("composer.attachmentInsertFailed"),
          );
        });
    });
    fileInput.click();
  }

  private appendTag(tag: string): void {
    const normalized = tag.trim().replace(/^#+/, "");
    if (!normalized) return;
    const token = `#${normalized}`;
    if (this.editor.value.includes(token)) {
      this.setMobileTagsOpen(false);
      this.editor.focus();
      return;
    }
    const start = this.editor.selectionStart;
    const prefix =
      start > 0 && !/\s$/.test(this.editor.value.slice(0, start)) ? " " : "";
    this.insertText(`${prefix}${token} `);
    this.setMobileTagsOpen(false);
  }

  private handleTagTool(): void {
    if (!Platform.isMobile || !this.mobileLayer) {
      this.insertText("#");
      return;
    }
    this.setMobileTagsOpen(!this.el.classList.contains("is-mobile-tags-open"));
  }

  private setMobileTagsOpen(open: boolean): void {
    if (!this.mobileLayer) return;
    this.el.classList.toggle("is-mobile-tags-open", open);
    this.tagToolButton.classList.toggle("is-active", open);
    this.tagToolButton.setAttribute("aria-expanded", String(open));
  }

  private setupMobileSheet(parent: HTMLElement): void {
    if (!Platform.isMobile) return;
    const layer = createDiv({
      cls: "zss-mobile-composer-layer",
      attr: { "aria-hidden": "true" },
    });
    layer.hidden = true;
    const backdrop = layer.createDiv({ cls: "zss-mobile-composer-backdrop" });
    backdrop.addEventListener("click", () => this.closeMobileSheet());
    const stage = layer.createDiv({ cls: "zss-mobile-composer-stage" });
    const panel = stage.createDiv({
      cls: "zss-mobile-composer-panel",
      attr: {
        role: "dialog",
        "aria-modal": "true",
        "aria-label": t("composer.sheetTitle"),
      },
    });
    const head = panel.createDiv({ cls: "zss-mobile-composer-head" });
    head.createSpan({ cls: "zss-mobile-composer-grabber" });
    head.createEl("strong", {
      cls: "zss-mobile-composer-title",
      text: t("composer.sheetTitle"),
    });
    const dismiss = head.createEl("button", {
      cls: "zss-mobile-composer-dismiss",
      text: t("composer.collapse"),
      attr: {
        type: "button",
        "aria-label": t("composer.dismiss"),
      },
    });
    dismiss.addEventListener("click", () => this.closeMobileSheet());
    panel.appendChild(this.el);
    this.el.addClass("is-mobile-sheet");
    layer.addEventListener("keydown", this.handleMobileKeydown);
    const host = parent.closest<HTMLElement>(".inkprint-view") ?? parent.ownerDocument.body;
    host.appendChild(layer);
    this.mobileLayer = layer;
    this.mobileAppRoot =
      host.querySelector<HTMLElement>(".zss-app") ??
      (host.classList.contains("zss-app") ? host : null);
    this.setMobileTagsOpen(false);
  }

  private openMobileSheet(): void {
    const layer = this.mobileLayer;
    if (!layer) return;
    this.clearMobileCloseWait();
    this.stopMobileRevealTracking();
    this.mobileBaselineHeight = window.innerHeight;
    this.mobileBaselineWidth = window.innerWidth;
    this.mobileKeyboardHeight = 0;
    this.mobileKeyboardEpoch = window.performance.now();
    layer.hidden = false;
    layer.classList.remove("is-closing", "is-open", "is-keyboard-open");
    layer.classList.add("is-active", "is-keyboard-tracking");
    layer.setAttribute("aria-hidden", "false");
    this.mobileAppRoot?.classList.add("has-open-mobile-composer");
    document.body.classList.add("inkprint-mobile-composer-open");
    this.attachMobileViewport();
    this.syncMobileViewport();
    // Keep the first focus inside the original tap/click gesture so mobile WebViews open the keyboard.
    this.editor.view.contentDOM.focus({ preventScroll: true });
    this.scheduleMobileReveal(layer);
  }

  private closeMobileSheet(): void {
    const layer = this.mobileLayer;
    if (!layer || layer.hidden) return;
    this.stopMobileRevealTracking();
    this.clearMobileCloseWait();
    this.setMobileTagsOpen(false);
    layer.classList.remove("is-open");
    layer.classList.add("is-closing");
    layer.setAttribute("aria-hidden", "true");
    if (this.editingEntryId) this.cancelEdit();
    this.editor.view.contentDOM.blur();

    const finish = (): void => {
      if (this.mobileLayer !== layer || layer.classList.contains("is-open")) return;
      this.clearMobileCloseWait();
      layer.classList.remove(
        "is-active",
        "is-closing",
        "is-keyboard-open",
        "is-keyboard-tracking",
      );
      layer.hidden = true;
      this.mobileAppRoot?.classList.remove("has-open-mobile-composer");
      document.body.classList.remove(
        "inkprint-mobile-composer-open",
        "inkprint-mobile-composer-revealed",
      );
      this.detachMobileViewport();
      this.mobileKeyboardHeight = 0;
    };

    if (this.prefersReducedMotion()) {
      finish();
      return;
    }

    const panel = layer.querySelector<HTMLElement>(
      ".zss-mobile-composer-panel",
    );
    const onTransitionEnd = (event: TransitionEvent): void => {
      if (event.target === panel && event.propertyName === "transform") finish();
    };
    panel?.addEventListener("transitionend", onTransitionEnd);
    this.mobileCloseCleanup = () => {
      panel?.removeEventListener("transitionend", onTransitionEnd);
    };
    this.mobileCloseTimer = window.setTimeout(
      finish,
      MOBILE_COMPOSER_CLOSE_FALLBACK_MS,
    );
  }

  private scheduleMobileReveal(layer: HTMLElement): void {
    const epoch = ++this.mobileOpenEpoch;
    const startedAt = window.performance.now();
    const reveal = (): void => {
      if (
        epoch !== this.mobileOpenEpoch ||
        this.mobileLayer !== layer ||
        layer.hidden ||
        layer.classList.contains("is-closing") ||
        layer.classList.contains("is-open")
      ) {
        return;
      }
      this.syncMobileViewport();
      // Force the hidden resting position before the sheet transition starts.
      void layer.offsetWidth;
      layer.classList.add("is-open");
      document.body.classList.add("inkprint-mobile-composer-revealed");
      if (this.mobileRevealTimer !== null) {
        window.clearTimeout(this.mobileRevealTimer);
        this.mobileRevealTimer = null;
      }
    };
    const track = (): void => {
      this.mobileRevealFrame = null;
      if (epoch !== this.mobileOpenEpoch || this.mobileLayer !== layer || layer.hidden) {
        return;
      }
      const keyboardOpen = this.syncMobileViewport();
      if (keyboardOpen) reveal();
      if (window.performance.now() - startedAt < MOBILE_COMPOSER_REVEAL_TRACK_MS) {
        this.mobileRevealFrame = window.requestAnimationFrame(track);
      } else {
        layer.classList.remove("is-keyboard-tracking");
      }
    };
    this.mobileRevealFrame = window.requestAnimationFrame(track);
    this.mobileRevealTimer = window.setTimeout(
      reveal,
      this.prefersReducedMotion() ? 0 : MOBILE_COMPOSER_REVEAL_DELAY_MS,
    );
  }

  private stopMobileRevealTracking(): void {
    this.mobileOpenEpoch += 1;
    if (this.mobileRevealTimer !== null) {
      window.clearTimeout(this.mobileRevealTimer);
      this.mobileRevealTimer = null;
    }
    if (this.mobileRevealFrame !== null) {
      window.cancelAnimationFrame(this.mobileRevealFrame);
      this.mobileRevealFrame = null;
    }
    this.mobileLayer?.classList.remove("is-keyboard-tracking");
  }

  private clearMobileCloseWait(): void {
    if (this.mobileCloseTimer !== null) {
      window.clearTimeout(this.mobileCloseTimer);
      this.mobileCloseTimer = null;
    }
    this.mobileCloseCleanup?.();
    this.mobileCloseCleanup = null;
  }

  private readonly handleMobileKeydown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    this.closeMobileSheet();
  };

  private readonly handleMobileViewportChange = (): void => {
    if (
      this.mobileKeyboardHeight === 0 &&
      window.innerWidth !== this.mobileBaselineWidth
    ) {
      this.mobileBaselineWidth = window.innerWidth;
      this.mobileBaselineHeight = window.innerHeight;
    }
    this.syncMobileViewport();
  };

  private attachMobileViewport(): void {
    if (this.mobileViewportAttached) return;
    this.mobileViewportAttached = true;
    window.addEventListener("resize", this.handleMobileViewportChange);
    window.addEventListener("orientationchange", this.handleMobileViewportChange);
    window.visualViewport?.addEventListener("resize", this.handleMobileViewportChange);
    window.visualViewport?.addEventListener("scroll", this.handleMobileViewportChange);
    window.addEventListener("keyboardWillShow", this.handleCapacitorKeyboardShow);
    window.addEventListener("keyboardDidShow", this.handleCapacitorKeyboardShow);
    window.addEventListener("keyboardWillHide", this.handleCapacitorKeyboardHide);
    window.addEventListener("keyboardDidHide", this.handleCapacitorKeyboardHide);
  }

  private detachMobileViewport(): void {
    if (!this.mobileViewportAttached) return;
    this.mobileViewportAttached = false;
    window.removeEventListener("resize", this.handleMobileViewportChange);
    window.removeEventListener("orientationchange", this.handleMobileViewportChange);
    window.visualViewport?.removeEventListener("resize", this.handleMobileViewportChange);
    window.visualViewport?.removeEventListener("scroll", this.handleMobileViewportChange);
    window.removeEventListener("keyboardWillShow", this.handleCapacitorKeyboardShow);
    window.removeEventListener("keyboardDidShow", this.handleCapacitorKeyboardShow);
    window.removeEventListener("keyboardWillHide", this.handleCapacitorKeyboardHide);
    window.removeEventListener("keyboardDidHide", this.handleCapacitorKeyboardHide);
  }

  private syncMobileViewport(): boolean {
    const layer = this.mobileLayer;
    if (!layer) return false;
    const viewport = window.visualViewport;
    const visualHeight = Math.max(240, Math.round(viewport?.height ?? window.innerHeight));
    const visualTop = Math.max(0, Math.round(viewport?.offsetTop ?? 0));
    const baseline = this.mobileBaselineHeight || window.innerHeight;
    const visualKeyboardInset = Math.max(0, baseline - visualHeight);
    const remainingKeyboardInset =
      this.mobileKeyboardHeight > 0
        ? Math.max(0, this.mobileKeyboardHeight - visualKeyboardInset)
        : 0;
    const height = Math.max(240, visualHeight - remainingKeyboardInset);
    const top = visualTop;
    const keyboardOpen = this.mobileKeyboardHeight > 0 || visualKeyboardInset > 120;
    layer.style.setProperty("--zss-mobile-viewport-height", `${height}px`);
    layer.style.setProperty("--zss-mobile-viewport-top", `${top}px`);
    layer.classList.toggle("is-keyboard-open", keyboardOpen);
    return keyboardOpen;
  }

  private readonly handleCapacitorKeyboardShow = (event: Event): void => {
    if (event.timeStamp > 0 && event.timeStamp < this.mobileKeyboardEpoch) return;
    const keyboardEvent = event as Event & {
      keyboardHeight?: number;
      detail?: { keyboardHeight?: number };
    };
    const value = keyboardEvent.keyboardHeight ?? keyboardEvent.detail?.keyboardHeight;
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return;
    this.mobileKeyboardHeight = Math.round(value);
    this.syncMobileViewport();
  };

  private readonly handleCapacitorKeyboardHide = (event: Event): void => {
    if (event.timeStamp > 0 && event.timeStamp < this.mobileKeyboardEpoch) return;
    this.mobileKeyboardHeight = 0;
    this.syncMobileViewport();
  };

  private focusSoon(): void {
    window.setTimeout(() => {
      this.editor.focus();
    }, 0);
  }

  private updateAvailability(hasContent: boolean): void {
    this.el.toggleAttribute("data-empty", !hasContent);
    this.saveButton.disabled = !this.editable || !hasContent;
  }

  private useDraftScope(scope: string): void {
    if (scope === this.draftScope) return;
    this.flushPendingDraft();
    this.draftScope = scope;
    this.restoreDraft();
  }

  private restoreDraft(): void {
    if (!this.draftScope || this.editingEntryId) return;
    const draft = this.options.drafts?.get(this.draftScope) ?? "";
    if (this.editor.value !== draft) this.editor.restore(draft);
    this.updateAvailability(this.editor.hasContent);
  }

  private persistDraft(body: string): void {
    if (!this.draftScope || this.editingEntryId) return;
    this.options.drafts?.set(this.draftScope, body);
  }

  private scheduleDraftPersist(): void {
    if (!this.draftScope || this.editingEntryId) return;
    this.cancelPendingDraft();
    this.draftTimer = window.setTimeout(() => {
      this.draftTimer = null;
      this.persistDraft(this.editor.value);
    }, 120);
  }

  private flushPendingDraft(): void {
    if (this.draftTimer === null) return;
    this.cancelPendingDraft();
    this.persistDraft(this.editor.value);
  }

  private cancelPendingDraft(): void {
    if (this.draftTimer === null) return;
    window.clearTimeout(this.draftTimer);
    this.draftTimer = null;
  }

  private defaultSaveLabel(): string {
    return Platform.isMobile ? t("composer.send") : t("composer.saveToday");
  }

  private prefersReducedMotion(): boolean {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }
}
