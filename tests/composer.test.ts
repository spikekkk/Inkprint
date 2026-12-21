import { afterEach, describe, expect, it, vi } from "vitest";
import { EditorView } from "@codemirror/view";
import { Platform } from "obsidian";
import { Composer } from "../src/ui/Composer";

describe("Composer", () => {
  it("keeps task creation in the composer without the legacy checkbox importer", () => {
    const host = document.createElement("div");
    new Composer(host, {
      tags: ["此刻的心情"],
      onSave: vi.fn(),
      onUpdate: vi.fn(),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });

    const labels = Array.from(
      host.querySelectorAll<HTMLButtonElement>(".zss-tool-button"),
    )
      .filter((button) => !button.hidden)
      .map((button) => button.getAttribute("aria-label"));
    expect(labels).toEqual([
      "标签",
      "关联",
      "附件",
      "未来待办",
      "创建长文",
    ]);
  });

  it("inserts a task checkbox directly into the current composer", async () => {
    const host = document.createElement("div");
    const composer = new Composer(host, {
      tags: ["此刻的心情"],
      onSave: vi.fn(),
      onUpdate: vi.fn(),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });

    composer.insertTask();
    const editor = EditorView.findFromDOM(host.querySelector<HTMLElement>(".cm-editor")!);
    expect(editor?.state.doc.toString()).toBe("- [ ] ");

    const checkbox = host.querySelector<HTMLInputElement>(".zss-cm-task-checkbox");
    expect(checkbox).not.toBeNull();
    checkbox?.click();
    expect(editor?.state.doc.toString()).toBe("- [x] ");
  });

  it("keeps the primary save action disabled until there is content", () => {
    const host = document.createElement("div");
    const composer = new Composer(host, {
      tags: ["此刻的心情"],
      onSave: vi.fn(),
      onUpdate: vi.fn(),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });
    const save = host.querySelector<HTMLButtonElement>('[aria-label="收进今天"]');
    expect(save?.disabled).toBe(true);

    composer.insertText("今天值得记住");
    expect(save?.disabled).toBe(false);
  });

  it("renders image embeds as removable composer thumbnails", () => {
    const host = document.createElement("div");
    const composer = new Composer(host, {
      tags: [],
      onSave: vi.fn(),
      onUpdate: vi.fn(),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
      resolveImage: (path) => `app://vault/${path}`,
    });

    composer.insertText("![[Attachments/dusk.png]]");
    const preview = host.querySelector<HTMLElement>(".zss-cm-image");
    expect(preview).not.toBeNull();
    expect(preview?.querySelector("img")?.getAttribute("src")).toBe(
      "app://vault/Attachments/dusk.png",
    );

    preview?.querySelector<HTMLButtonElement>('[aria-label="移除图片"]')?.click();
    const editor = EditorView.findFromDOM(host.querySelector<HTMLElement>(".cm-editor")!);
    expect(editor?.state.doc.toString()).toBe("");
  });

  it("uses Enter to save while Shift+Enter remains available for new lines", async () => {
    const host = document.createElement("div");
    const onSave = vi.fn(async () => undefined);
    const composer = new Composer(host, {
      tags: [],
      onSave,
      onUpdate: vi.fn(),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });
    composer.insertText("回车发送");
    const input = host.querySelector<HTMLElement>(".cm-content")!;

    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", shiftKey: true, bubbles: true }),
    );
    expect(onSave).not.toHaveBeenCalled();

    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledWith("回车发送"));
  });

  it("switches to update mode when editing an existing entry", async () => {
    const host = document.createElement("div");
    const onUpdate = vi.fn(async () => undefined);
    const composer = new Composer(host, {
      tags: [],
      onSave: vi.fn(),
      onUpdate,
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });
    composer.beginEdit("entry-old", "原来的记录");
    const save = host.querySelector<HTMLButtonElement>('[aria-label="保存修改"]');
    expect(save?.disabled).toBe(false);
    expect(host.querySelector('[aria-label="取消编辑"]')).not.toBeNull();

    host.querySelector<HTMLElement>(".cm-content")!.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    await vi.waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith("entry-old", "原来的记录"),
    );
  });
});

describe("Composer mobile sheet", () => {
  afterEach(() => {
    (Platform as { isMobile: boolean }).isMobile = false;
  });

  it("moves writing into a bottom sheet and reveals tags only on request", async () => {
    (Platform as { isMobile: boolean }).isMobile = true;
    const view = document.createElement("div");
    view.className = "inkprint-view";
    const app = document.createElement("div");
    app.className = "zss-app";
    view.append(app);
    document.body.append(view);
    const host = document.createElement("div");
    app.append(host);
    const composer = new Composer(host, {
      tags: ["此刻的心情", "对明天说句话"],
      onSave: vi.fn(async () => undefined),
      onUpdate: vi.fn(async () => undefined),
      onOpenRelations: vi.fn(),
      onOpenFutureTask: vi.fn(),
      onCreateLongform: vi.fn(),
      onInsertAttachment: vi.fn(),
    });
    const layer = view.querySelector<HTMLElement>(".zss-mobile-composer-layer");
    expect(layer).not.toBeNull();
    expect(layer?.hidden).toBe(true);
    expect(layer?.querySelector(".zss-mobile-composer-surface")).toBeNull();
    expect(host.querySelector(".zss-composer")).toBeNull();
    expect(layer?.querySelector(".zss-mobile-composer-panel .zss-composer")).not.toBeNull();

    composer.focus();
    expect(layer?.hidden).toBe(false);
    expect(layer?.classList.contains("is-active")).toBe(true);
    expect(layer?.classList.contains("is-open")).toBe(false);
    expect(app.classList.contains("has-open-mobile-composer")).toBe(true);
    expect(document.activeElement).toBe(layer?.querySelector(".cm-content"));
    expect(
      layer?.querySelector(".zss-mobile-composer-dismiss")?.textContent,
    ).toBe("收起");

    const baseline = window.innerHeight;
    const keyboardShow = new Event("keyboardWillShow");
    Object.defineProperty(keyboardShow, "keyboardHeight", { value: 300 });
    window.dispatchEvent(keyboardShow);
    await vi.waitFor(() => expect(layer?.classList.contains("is-open")).toBe(true));
    expect(
      document.body.classList.contains("inkprint-mobile-composer-revealed"),
    ).toBe(true);
    expect(layer?.style.getPropertyValue("--zss-mobile-viewport-height")).toBe(
      `${baseline - 300}px`,
    );
    expect(layer?.classList.contains("is-keyboard-open")).toBe(true);
    window.dispatchEvent(new Event("keyboardDidHide"));
    expect(layer?.style.getPropertyValue("--zss-mobile-viewport-height")).toBe(
      `${baseline}px`,
    );
    expect(layer?.classList.contains("is-keyboard-open")).toBe(false);

    const tagTool = layer?.querySelector<HTMLButtonElement>('[aria-label="标签"]');
    expect(tagTool?.getAttribute("aria-expanded")).toBe("false");
    tagTool?.click();
    expect(composer.el.classList.contains("is-mobile-tags-open")).toBe(true);
    expect(tagTool?.getAttribute("aria-expanded")).toBe("true");

    layer?.querySelector<HTMLButtonElement>(".zss-composer-tag")?.click();
    expect(composer.el.classList.contains("is-mobile-tags-open")).toBe(false);
    const editor = EditorView.findFromDOM(
      layer!.querySelector<HTMLElement>(".cm-editor")!,
    );
    expect(editor?.state.doc.toString()).toContain("#此刻的心情");

    layer?.querySelector<HTMLButtonElement>(".zss-mobile-composer-dismiss")?.click();
    expect(layer?.classList.contains("is-open")).toBe(false);
    expect(layer?.classList.contains("is-closing")).toBe(true);
    expect(layer?.hidden).toBe(false);
    expect(app.classList.contains("has-open-mobile-composer")).toBe(true);
    expect(document.body.classList.contains("inkprint-mobile-composer-open")).toBe(
      true,
    );
    expect(
      document.body.classList.contains("inkprint-mobile-composer-revealed"),
    ).toBe(true);
    await vi.waitFor(() => expect(layer?.hidden).toBe(true));
    expect(layer?.classList.contains("is-closing")).toBe(false);
    expect(app.classList.contains("has-open-mobile-composer")).toBe(false);
    expect(
      document.body.classList.contains("inkprint-mobile-composer-revealed"),
    ).toBe(false);

    composer.destroy();
    expect(view.querySelector(".zss-mobile-composer-layer")).toBeNull();
    view.remove();
  });
});
