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
      created: "2026-11-22",
      title: "2026-11-22",
    });
  });

  it("renders Templater date expressions into frontmatter and Dataview code", async () => {
    const template = { path: "Template/Daily.md" } as TFile;
    const note = { path: "Moments/Daily/2026-12-21.md" } as TFile;
    const templateContent = [
      "---",
      "date: <% tp.file.creation_date(\"YYYY-MM-DD-dddd\") %>",
      "Today_Story: |-",
      "  - 发生了什么：",
      "  - 学到什么：",
      "---",
      "![[Monthly Review <% tp.date.now(\"YYYY-MMM\", \"P-0M\") %>]]",
      "![[Weekly Review <%tp.date.now(\"YYYY-ww\") %>]]",
      "<% tp.frontmatter.Today_Story %>",
      "```dataview",
      "where file.cday = date(<% tp.file.creation_date(\"YYYY-MM-DD\") %>)",
      "```",
      "",
    ].join("\n");
    let markdown = templateContent;
    const frontmatter: Record<string, unknown> = {
      date: "<% tp.file.creation_date(\"YYYY-MM-DD-dddd\") %>",
      Today_Story: "- 发生了什么：\n- 学到什么：",
    };
    const modify = vi.fn(async (_file: TFile, next: string) => {
      markdown = next;
    });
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
        file === template ? templateContent : markdown,
      ),
      modify,
    } as unknown as Vault;
    const app = {
      vault,
      fileManager: { processFrontMatter },
    } as unknown as App;
    const service = new DailyNoteMetadataService(app, {
      dailyFolder: "Moments/Daily",
      dailyFormat: "YYYY-MM-DD",
      dailyTemplate: template.path,
    });

    await service.normalizeFile(note, "2026-12-21", true);

    expect(modify).toHaveBeenCalledWith(note, expect.any(String));
    expect(markdown).toContain("date: 2026-12-21-Monday");
    expect(markdown).toContain("Monthly Review 2026-Dec");
    expect(markdown).toContain("Weekly Review 2026-52");
    expect(markdown).toContain("- 发生了什么：");
    expect(markdown).toContain("where file.cday = date(2026-12-21)");
    expect(markdown).not.toContain("<%");
    expect(frontmatter.date).toBe("2026-12-21");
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
