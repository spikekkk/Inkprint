import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { TFile, TFolder } from "obsidian";
import { SearchPage } from "../src/ui/SearchPage";
import { VaultPage } from "../src/ui/VaultPage";
import type { AppShell } from "../src/ui/AppShell";

describe("Obsidian component integration", () => {
  it("uses the built-in SearchComponent and simple-search ranking", async () => {
    const host = document.createElement("div");
    const shell = {
      options: {
        app: {
          metadataCache: { getFileCache: vi.fn() },
          commands: { executeCommandById: vi.fn() },
          workspace: { openLinkText: vi.fn() },
        },
        vault: {
          getAbstractFileByPath: () => null,
          cachedRead: vi.fn(),
        },
        settings: {
          dailyFolder: "Daily",
          longformFolder: "Longform",
        },
        services: {
          dailyIndex: {
            snapshot: vi.fn(async () => ({
              entries: [
                {
                  day: "2026-12-20",
                  filePath: "Daily/2026-12-20.md",
                  entry: {
                    entryId: "entry-1",
                    createdAt: "2026-12-20T10:00:00+08:00",
                    body: "今天继续整理设计笔记",
                    tags: ["灵感"],
                    blockId: "entry-1",
                  },
                },
              ],
            })),
          },
        },
      },
    } as unknown as AppShell;

    const page = new SearchPage(shell);
    await page.render(host);

    const input = host.querySelector<HTMLInputElement>('input[type="search"]');
    expect(input).not.toBeNull();
    input!.value = "设计";
    input!.dispatchEvent(new Event("input", { bubbles: true }));
    expect(host.querySelectorAll(".zss-search-result")).toHaveLength(1);
    expect(host.querySelector(".zss-search-result")?.textContent).toContain("设计笔记");
  });

  it("delegates file deletion confirmation and trash handling to Obsidian", async () => {
    const host = document.createElement("div");
    const originalFile = Object.assign(new TFile(), {
      path: "Daily/2026-12-20.md",
      basename: "2026-12-20",
      extension: "md",
      stat: { mtime: 1 },
    });
    let notes: TFile[] = [originalFile];
    const folder = Object.assign(new TFolder(), {
      path: "Daily",
      name: "Daily",
      children: notes,
      isRoot: () => false,
    });
    const promptForDeletion = vi.fn(async () => true);
    const trashFile = vi.fn(async () => {
      notes = [];
    });
    const listNotes = vi.fn(() => notes);
    const shell = {
      options: {
        app: {
          fileManager: { promptForDeletion, trashFile },
          workspace: { getLeaf: vi.fn() },
        },
        services: {
          folders: {
            listFolders: () => [
              {
                folder,
                path: "Daily",
                label: "Daily",
                depth: 1,
                noteCount: notes.length,
                templatePath: null,
              },
            ],
            listNotes,
            renameFolder: vi.fn(),
            createNote: vi.fn(),
          },
        },
      },
    } as unknown as AppShell;

    const page = new VaultPage(shell);
    page.render(host);
    host.querySelector<HTMLButtonElement>(".zss-vault-file-delete")?.click();

    await vi.waitFor(() => {
      expect(promptForDeletion).toHaveBeenCalledWith(originalFile);
      expect(trashFile).toHaveBeenCalledWith(originalFile);
    });
  });

  it("uses Obsidian's suggested-picker and form component APIs", () => {
    const relation = readFileSync(
      resolve(process.cwd(), "src/ui/RelationPickerModal.ts"),
      "utf8",
    );
    const longform = readFileSync(
      resolve(process.cwd(), "src/ui/LongformModal.ts"),
      "utf8",
    );
    const search = readFileSync(
      resolve(process.cwd(), "src/ui/SearchPage.ts"),
      "utf8",
    );
    expect(relation).toContain("extends FuzzySuggestModal<RelationCandidate>");
    expect(longform).toContain("new TextComponent");
    expect(longform).toContain("new DropdownComponent");
    expect(longform).toContain("new ButtonComponent");
    expect(search).toContain("new SearchComponent");
    expect(search).toContain("prepareSimpleSearch");
    expect(search).toContain("sortSearchResults");
  });
});
