import actualMoment from "moment";

export function normalizePath(path: string): string {
  return path
    .replace(/\\/g, "/")
    .replace(/\/+/g, "/")
    .replace(/^\/|\/$/g, "");
}

export function getLanguage(): string {
  return "zh-CN";
}

export const Platform = {
  isMobile: false,
  isDesktop: true,
};

export const moment = actualMoment;

export class TFile {
  path = "";
  basename = "";
  extension = "md";
}

export class TFolder {
  path = "";
}

export function setIcon(): void {}

export class Notice {
  constructor(readonly message: string) {}
}

export class Modal {
  readonly containerEl = document.createElement("div");
  readonly modalEl = document.createElement("div");
  readonly contentEl = document.createElement("div");

  constructor(readonly app: unknown) {
    this.containerEl.append(this.modalEl);
    this.modalEl.append(this.contentEl);
  }

  open(): void {}
  close(): void {}
}

export class FuzzySuggestModal<T> extends Modal {
  limit = 100;
  emptyStateText = "";
  readonly inputEl = document.createElement("input");

  setPlaceholder(placeholder: string): void {
    this.inputEl.placeholder = placeholder;
  }

  onOpen(): void {}
}

export class TextComponent {
  readonly inputEl = document.createElement("input");

  constructor(readonly containerEl: HTMLElement) {
    this.inputEl.type = "text";
    containerEl.appendChild(this.inputEl);
  }

  setValue(value: string): this {
    this.inputEl.value = value;
    return this;
  }

  getValue(): string {
    return this.inputEl.value;
  }

  setPlaceholder(value: string): this {
    this.inputEl.placeholder = value;
    return this;
  }

  onChange(callback: (value: string) => unknown): this {
    this.inputEl.addEventListener("input", () => callback(this.inputEl.value));
    return this;
  }
}

export class SearchComponent extends TextComponent {
  constructor(containerEl: HTMLElement) {
    super(containerEl);
    this.inputEl.type = "search";
  }
}

export class DropdownComponent {
  readonly selectEl = document.createElement("select");

  constructor(readonly containerEl: HTMLElement) {
    containerEl.appendChild(this.selectEl);
  }

  addOption(value: string, display: string): this {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = display;
    this.selectEl.appendChild(option);
    return this;
  }

  setValue(value: string): this {
    this.selectEl.value = value;
    return this;
  }

  getValue(): string {
    return this.selectEl.value;
  }

  onChange(callback: (value: string) => unknown): this {
    this.selectEl.addEventListener("change", () => callback(this.selectEl.value));
    return this;
  }
}

export class ButtonComponent {
  readonly buttonEl = document.createElement("button");

  constructor(readonly containerEl: HTMLElement) {
    this.buttonEl.type = "button";
    containerEl.appendChild(this.buttonEl);
  }

  setButtonText(value: string): this {
    this.buttonEl.textContent = value;
    return this;
  }

  setClass(value: string): this {
    value.split(/\s+/).filter(Boolean).forEach((cls) => this.buttonEl.classList.add(cls));
    return this;
  }

  setCta(): this {
    return this.setClass("mod-cta");
  }

  setDestructive(): this {
    return this.setClass("mod-warning");
  }

  setDisabled(disabled: boolean): this {
    this.buttonEl.disabled = disabled;
    return this;
  }

  setIcon(): this {
    return this;
  }

  setTooltip(value: string): this {
    this.buttonEl.setAttribute("aria-label", value);
    return this;
  }

  onClick(callback: (event: MouseEvent) => unknown): this {
    this.buttonEl.addEventListener("click", callback);
    return this;
  }
}

export function prepareSimpleSearch(query: string): (text: string) => {
  score: number;
  matches: Array<[number, number]>;
} | null {
  const normalized = query.toLocaleLowerCase();
  return (text: string) => {
    const index = text.toLocaleLowerCase().indexOf(normalized);
    return index >= 0
      ? { score: -index, matches: [[index, index + normalized.length]] }
      : null;
  };
}

export function sortSearchResults(
  results: Array<{ match: { score: number } }>,
): void {
  results.sort((first, second) => second.match.score - first.match.score);
}

export class MenuItem {
  title = "";
  icon = "";
  callback: (() => void) | null = null;

  setTitle(title: string): this {
    this.title = title;
    return this;
  }

  setIcon(icon: string): this {
    this.icon = icon;
    return this;
  }

  onClick(callback: () => void): this {
    this.callback = callback;
    return this;
  }
}

export class Menu {
  readonly items: MenuItem[] = [];
  shownAt: MouseEvent | null = null;

  addItem(configure: (item: MenuItem) => void): this {
    const item = new MenuItem();
    configure(item);
    this.items.push(item);
    return this;
  }

  showAtMouseEvent(event: MouseEvent): void {
    this.shownAt = event;
  }
}

interface CreateElementOptions {
  cls?: string;
  text?: string;
  attr?: Record<string, string | number | boolean | null | undefined>;
}

function createDetachedElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options?: CreateElementOptions,
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (options?.cls) element.className = options.cls;
  if (options?.text) element.textContent = options.text;
  Object.entries(options?.attr ?? {}).forEach(([name, value]) => {
    if (value !== null && value !== undefined) element.setAttribute(name, String(value));
  });
  return element;
}

function createElement<K extends keyof HTMLElementTagNameMap>(
  this: HTMLElement,
  tag: K,
  options?: CreateElementOptions,
): HTMLElementTagNameMap[K] {
  const element = createDetachedElement(tag, options);
  this.appendChild(element);
  return element;
}

Object.assign(globalThis, {
  createEl: createDetachedElement,
  createDiv(options?: CreateElementOptions) {
    return createDetachedElement("div", options);
  },
  createSpan(options?: CreateElementOptions) {
    return createDetachedElement("span", options);
  },
});

Object.assign(HTMLElement.prototype, {
  createEl: createElement,
  createDiv(options?: CreateElementOptions) {
    return createElement.call(this, "div", options);
  },
  createSpan(options?: CreateElementOptions) {
    return createElement.call(this, "span", options);
  },
  empty(this: HTMLElement) {
    this.replaceChildren();
  },
  addClass(this: HTMLElement, ...classes: string[]) {
    this.classList.add(...classes);
  },
  toggleClass(this: HTMLElement, cls: string, value: boolean) {
    this.classList.toggle(cls, value);
  },
  setText(this: HTMLElement, text: string) {
    this.textContent = text;
  },
});

Object.defineProperty(Range.prototype, "getClientRects", {
  configurable: true,
  value: () => [],
});
