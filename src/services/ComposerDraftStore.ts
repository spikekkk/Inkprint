import type { App } from "obsidian";

export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class ComposerDraftStore {
  private readonly pending = new Map<string, string>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor(
    private readonly storage: DraftStorage,
    private readonly prefix: string,
    private readonly delayMs = 240,
  ) {}

  get(scope: string): string {
    if (this.pending.has(scope)) return this.pending.get(scope) ?? "";
    try {
      return this.storage.getItem(this.key(scope)) ?? "";
    } catch {
      return "";
    }
  }

  set(scope: string, body: string): void {
    if (!body.trim()) {
      this.delete(scope);
      return;
    }
    this.pending.set(scope, body);
    const previous = this.timers.get(scope);
    if (previous) clearTimeout(previous);
    this.timers.set(
      scope,
      setTimeout(() => this.flushScope(scope), this.delayMs),
    );
  }

  delete(scope: string): void {
    const timer = this.timers.get(scope);
    if (timer) clearTimeout(timer);
    this.timers.delete(scope);
    this.pending.delete(scope);
    try {
      this.storage.removeItem(this.key(scope));
    } catch {
      // Storage can be unavailable in privacy-restricted WebViews.
    }
  }

  flush(): void {
    for (const scope of [...this.pending.keys()]) this.flushScope(scope);
  }

  dispose(): void {
    this.flush();
  }

  private flushScope(scope: string): void {
    const timer = this.timers.get(scope);
    if (timer) clearTimeout(timer);
    this.timers.delete(scope);
    const value = this.pending.get(scope);
    if (value === undefined) return;
    this.pending.delete(scope);
    try {
      this.storage.setItem(this.key(scope), value);
    } catch {
      // Keep the in-memory pending value for the current session.
      this.pending.set(scope, value);
    }
  }

  private key(scope: string): string {
    return `${this.prefix}:${scope}`;
  }
}

export function createComposerDraftStore(app: App): ComposerDraftStore {
  let identity = app.vault.getName?.() ?? "vault";
  try {
    const basePath = (
      app.vault.adapter as { getBasePath?: () => string }
    ).getBasePath?.();
    if (basePath) identity = basePath;
  } catch {
    // Mobile adapters may not expose a stable filesystem path.
  }
  return new ComposerDraftStore(
    window.localStorage,
    `inkprint.composer.v1.${stableHash(identity)}`,
  );
}

function stableHash(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}
