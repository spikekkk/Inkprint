import { describe, expect, it, vi } from "vitest";
import type { App, TFile } from "obsidian";
import { openLongformInNativeEditor } from "../src/ui/LongformHandoff";

describe("longform native handoff", () => {
  it("opens the created longform note in an Obsidian Markdown leaf", async () => {
    const file = { path: "Essays/长文.md" } as TFile;
    const openFile = vi.fn(async () => undefined);
    const getLeaf = vi.fn(() => ({ openFile }));
    const app = {
      vault: { getFileByPath: vi.fn(() => file) },
      workspace: { getLeaf },
    } as unknown as App;

    await openLongformInNativeEditor(app, file.path);

    expect(getLeaf).toHaveBeenCalledWith("tab");
    expect(openFile).toHaveBeenCalledWith(file);
  });

  it("fails clearly without opening a leaf when the note is missing", async () => {
    const getLeaf = vi.fn();
    const app = {
      vault: { getFileByPath: vi.fn(() => null) },
      workspace: { getLeaf },
    } as unknown as App;

    await expect(
      openLongformInNativeEditor(app, "Essays/missing.md"),
    ).rejects.toThrow(/missing\.md/u);
    expect(getLeaf).not.toHaveBeenCalled();
  });
});
