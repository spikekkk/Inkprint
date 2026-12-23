import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ComposerDraftStore,
  createComposerDraftStore,
} from "../src/services/ComposerDraftStore";

function memoryStorage() {
  const values = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      values.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      values.delete(key);
    }),
  };
}

describe("ComposerDraftStore", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("recovers a draft immediately, persists it after typing settles, and deletes it", () => {
    vi.useFakeTimers();
    const storage = memoryStorage();
    const drafts = new ComposerDraftStore(storage, "vault-a", 200);

    drafts.set("daily:2026-11-22", "一段还没写完的长草稿");

    expect(drafts.get("daily:2026-11-22")).toBe("一段还没写完的长草稿");
    expect(storage.setItem).not.toHaveBeenCalled();

    vi.advanceTimersByTime(200);
    expect(storage.setItem).toHaveBeenCalledTimes(1);

    const restored = new ComposerDraftStore(storage, "vault-a", 200);
    expect(restored.get("daily:2026-11-22")).toBe("一段还没写完的长草稿");

    drafts.delete("daily:2026-11-22");
    expect(drafts.get("daily:2026-11-22")).toBe("");
    expect(storage.removeItem).toHaveBeenCalledTimes(1);
  });

  it("keeps drafts isolated between vaults and dates", () => {
    const storage = memoryStorage();
    const first = new ComposerDraftStore(storage, "vault-a", 0);
    const second = new ComposerDraftStore(storage, "vault-b", 0);

    first.set("daily:2026-11-22", "A");
    first.set("daily:2026-11-23", "B");
    second.set("daily:2026-11-22", "C");
    first.flush();
    second.flush();

    expect(new ComposerDraftStore(storage, "vault-a", 0).get("daily:2026-11-22"))
      .toBe("A");
    expect(new ComposerDraftStore(storage, "vault-a", 0).get("daily:2026-11-23"))
      .toBe("B");
    expect(new ComposerDraftStore(storage, "vault-b", 0).get("daily:2026-11-22"))
      .toBe("C");
  });

  it("derives isolation from the active vault instead of exposing its path", () => {
    window.localStorage.clear();
    const app = (path: string) => ({
      vault: {
        getName: () => "同名仓库",
        adapter: { getBasePath: () => path },
      },
    });

    const first = createComposerDraftStore(app("/vaults/a") as never);
    const second = createComposerDraftStore(app("/vaults/b") as never);
    first.set("daily:2026-11-22", "A");
    second.set("daily:2026-11-22", "B");
    first.flush();
    second.flush();

    expect(
      createComposerDraftStore(app("/vaults/a") as never).get(
        "daily:2026-11-22",
      ),
    ).toBe("A");
    expect(Object.keys(window.localStorage).every((key) =>
      key.startsWith("inkprint.composer.v1."),
    )).toBe(true);
    expect(Object.keys(window.localStorage).join(" ")).not.toContain("/vaults/a");
  });
});
