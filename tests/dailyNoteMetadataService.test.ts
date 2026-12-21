import { describe, expect, it, vi } from "vitest";
import type { App, TFile, Vault } from "obsidian";
import { DailyNoteMetadataService } from "../src/services/DailyNoteMetadataService";

describe("DailyNoteMetadataService", () => {
  it("fills blank date properties using the selected daily note date", async () => {
    const template = { path: "Goals/目标树.md" } as TFile;
    const note = { path: "Goals/2026-11-22.md" } as TFile;
    const frontmatter: Record<string, unknown> = {
      date: null,
      created: null,
      title: "2026-11-22",
    };
    const processFrontMatter = vi.fn(
      async (
        _file: TFile,
        update: (properties: Record<string, unknown>) => void,
      ) => {
        update(frontmatter);
      },
    );
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === template.path ? template : null,
      ),
      cachedRead: vi.fn(async (file: TFile) =>
        file === template
          ? "---\ndate: {{date}}\ncreated: {{date:YYYY/MM/DD}}\ntitle: {{title}}\n---\n"
          : "---\ndate:\ncreated:\n---\n",
      ),
    } as unknown as Vault;
    const app = {
      vault,
      fileManager: { processFrontMatter },
    } as unknown as App;
    const service = new DailyNoteMetadataService(app, {
      dailyFolder: "Goals",
      dailyFormat: "YYYY-MM-DD",
      dailyTemplate: template.path,
    });

    await service.normalizeFile(note, "2026-11-22", true);

    expect(processFrontMatter).toHaveBeenCalledWith(note, expect.any(Function));
    expect(frontmatter).toEqual({
      date: "2026-11-22",
      created: "2026/11/22",
      title: "2026-11-22",
    });
  });

  it("repairs empty date properties when Obsidian opens a daily note", async () => {
    const note = { path: "Goals/2026-11-21.md" } as TFile;
    const frontmatter: Record<string, unknown> = {
      date: "",
      created: null,
    };
    const openHandlers: Array<(file: TFile | null) => void> = [];
    const processFrontMatter = vi.fn(
      async (
        _file: TFile,
        update: (properties: Record<string, unknown>) => void,
      ) => {
        update(frontmatter);
      },
    );
    const vault = {
      cachedRead: vi.fn(async () => "---\ndate:\ncreated:\n---\n"),
      on: vi.fn(() => ({ name: "create" })),
      offref: vi.fn(),
    } as unknown as Vault;
    const workspace = {
      on: vi.fn(
        (name: string, callback: (file: TFile | null) => void) => {
          if (name === "file-open") openHandlers.push(callback);
          return { name };
        },
      ),
      offref: vi.fn(),
      getActiveFile: vi.fn(() => null),
    };
    const app = {
      vault,
      workspace,
      fileManager: { processFrontMatter },
    } as unknown as App;
    const service = new DailyNoteMetadataService(app, {
      dailyFolder: "Goals",
      dailyFormat: "YYYY-MM-DD",
    });

    service.startWatching();
    for (const handler of openHandlers) handler(note);

    await vi.waitFor(() =>
      expect(frontmatter).toEqual({
        date: "2026-11-21",
        created: "2026-11-21",
      }),
    );
    service.dispose();
    expect((vault as unknown as { offref: ReturnType<typeof vi.fn> }).offref)
      .toHaveBeenCalled();
    expect(
      (workspace as unknown as { offref: ReturnType<typeof vi.fn> }).offref,
    ).toHaveBeenCalled();
  });
});
