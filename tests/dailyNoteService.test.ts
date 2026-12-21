import { describe, expect, it, vi } from "vitest";
import type { App, TFile, Vault } from "obsidian";
import { DailyNoteService } from "../src/services/DailyNoteService";
import {
  dailyDateKeyFromPath,
  dailyNotePathForDate,
  resolveDailyNoteSettings,
} from "../src/services/DailyNoteSettings";
import { serializeDailyEntry } from "../src/domain/dailyEntry";

describe("DailyNoteService", () => {
  it("creates the Daily note and appends an atomic entry", async () => {
    const createdFile = { path: "Daily/2026-11-15.md" };
    const create = vi.fn(async () => createdFile);
    const append = vi.fn(async () => undefined);
    const createFolder = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => null),
      createFolder,
      create,
      append,
    } as unknown as Vault;

    const service = new DailyNoteService(vault, {
      dailyFolder: "Daily",
      dailyHeading: "## 记录",
    });
    const entry = await service.append("2026-11-15", {
      entryId: "entry-20261115-101500-a1b2",
      createdAt: "2026-11-15T10:15:00+08:00",
      body: "今天先写下一句话。",
      tags: ["此刻的心情"],
    });

    expect(createFolder).toHaveBeenCalledWith("Daily");
    expect(create).toHaveBeenCalledWith("Daily/2026-11-15.md", "## 记录\n\n");
    expect(append).toHaveBeenCalledWith(
      createdFile,
      expect.stringContaining("^entry-20261115-101500-a1b2"),
    );
    expect(entry.blockId).toBe("entry-20261115-101500-a1b2");
  });

  it("does not append empty entries", async () => {
    const vault = {} as Vault;
    const service = new DailyNoteService(vault, {
      dailyFolder: "Daily",
      dailyHeading: "## 记录",
    });

    await expect(
      service.append("2026-11-15", {
        entryId: "entry-empty",
        createdAt: "2026-11-15T10:15:00+08:00",
        body: "   ",
        tags: [],
      }),
    ).rejects.toThrow("empty");
  });

  it("updates an existing entry in place while preserving its block id", async () => {
    const markdown = serializeDailyEntry({
      entryId: "entry-20261121-101500-a1b2",
      createdAt: "2026-11-21T10:15:00+08:00",
      body: "旧内容",
      tags: ["旧标签"],
    });
    const file = { path: "Daily/2026-11-21.md" };
    const process = vi.fn(async (_file, update: (value: string) => string) => update(markdown));
    const vault = {
      getFileByPath: vi.fn(() => file),
      process,
    } as unknown as Vault;
    const service = new DailyNoteService(vault, {
      dailyFolder: "Daily",
      dailyHeading: "## 记录",
    });

    const entry = await service.update(
      "2026-11-21",
      "entry-20261121-101500-a1b2",
      "更新后的内容 #新标签",
    );

    expect(process).toHaveBeenCalledWith(file, expect.any(Function));
    expect(entry).toEqual(
      expect.objectContaining({
        entryId: "entry-20261121-101500-a1b2",
        createdAt: "2026-11-21T10:15:00+08:00",
        editedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/),
        body: "更新后的内容 #新标签",
        tags: ["新标签"],
      }),
    );
  });

  it("reuses Obsidian Daily Notes settings, paths, and existing files", async () => {
    const existingFile = {
      path: "Goals/2026-11-21.md",
    } as TFile;
    const append = vi.fn(async () => undefined);
    const create = vi.fn();
    const createDailyNote = vi.fn();
    const getDailyNote = vi.fn(() => existingFile);
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => null),
      append,
      create,
      configDir: ".obsidian",
    } as unknown as Vault;
    const app = {
      internalPlugins: {
        getPluginById: vi.fn(() => ({
          enabled: true,
          instance: {
            options: {
              folder: "Goals",
              template: "Goals/目标树.md",
            },
            getDailyNote,
            getAllDailyNotes: () => ({
              "Goals/2026-11-21.md": existingFile,
            }),
            createDailyNote,
          },
        })),
      },
    } as unknown as App;

    const settings = await resolveDailyNoteSettings(
      app,
      vault,
      {
        dailyFolder: "Daily",
        dailyTemplate: "Template/Daily.md",
      },
    );
    const service = new DailyNoteService(
      vault,
      {
        dailyFolder: settings.folder,
        dailyHeading: "## 记录",
        dailyFormat: settings.format,
        dailyTemplate: settings.template,
      },
      app,
    );

    await service.append("2026-11-21", {
      entryId: "entry-20261121-101500-a1b2",
      createdAt: "2026-11-21T10:15:00+08:00",
      body: "沿用原生日记。",
      tags: [],
    });

    expect(settings).toEqual(
      expect.objectContaining({
        folder: "Goals",
        format: "YYYY-MM-DD",
        template: "Goals/目标树.md",
        source: "obsidian",
      }),
    );
    expect(getDailyNote).toHaveBeenCalled();
    expect(createDailyNote).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(append).toHaveBeenCalledWith(
      existingFile,
      expect.stringContaining("沿用原生日记"),
    );
  });

  it("delegates missing Daily notes to Obsidian's native getDailyNote pipeline", async () => {
    const createdFile = {
      path: "Goals/2026-11-22.md",
    } as TFile;
    const append = vi.fn(async () => undefined);
    const getDailyNote = vi.fn(async () => createdFile);
    const vault = {
      getFileByPath: vi.fn(() => null),
      append,
      create: vi.fn(),
    } as unknown as Vault;
    const app = {
      internalPlugins: {
        getPluginById: vi.fn(() => ({
          enabled: true,
          instance: {
            options: {
              folder: "Goals",
              template: "Goals/目标树.md",
            },
            getDailyNote,
          },
        })),
      },
    } as unknown as App;
    const service = new DailyNoteService(
      vault,
      {
        dailyFolder: "Goals",
        dailyHeading: "## 记录",
        dailyFormat: "YYYY-MM-DD",
        dailyTemplate: "Goals/目标树.md",
      },
      app,
    );

    await service.append("2026-11-22", {
      entryId: "entry-20261122-101500-a1b2",
      createdAt: "2026-11-22T10:15:00+08:00",
      body: "由原生模板创建的日记。",
      tags: [],
    });

    expect(getDailyNote).toHaveBeenCalledTimes(1);
    expect(append).toHaveBeenCalledWith(
      createdFile,
      expect.stringContaining("由原生模板创建的日记"),
    );
  });

  it("resolves custom Daily Notes formats and template content", async () => {
    const template = { path: "Goals/目标树.md" } as TFile;
    const createdFile = { path: "Goals/2026/11/2026-11-22.md" } as TFile;
    const create = vi.fn(async () => createdFile);
    const append = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === template.path ? template : null,
      ),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      cachedRead: vi.fn(async () => "# {{title}}\n\n{{date}}"),
      create,
      append,
    } as unknown as Vault;
    const format = "YYYY/MM/YYYY-MM-DD";
    const settings = { folder: "Goals", format };

    expect(dailyNotePathForDate("2026-11-22", settings)).toBe(
      "Goals/2026/11/2026-11-22.md",
    );
    expect(
      dailyDateKeyFromPath("Goals/2026/11/2026-11-22.md", settings),
    ).toBe("2026-11-22");

    const service = new DailyNoteService(vault, {
      dailyFolder: "Goals",
      dailyHeading: "## 记录",
      dailyFormat: format,
      dailyTemplate: template.path,
    });
    await service.append("2026-11-22", {
      entryId: "entry-20261122-101500-a1b2",
      createdAt: "2026-11-22T10:15:00+08:00",
      body: "模板路径。",
      tags: [],
    });

    expect(create).toHaveBeenCalledWith(
      "Goals/2026/11/2026-11-22.md",
      "# 2026-11-22\n\n2026-11-22",
    );
  });

  it("falls back to Obsidian's daily-notes.json when internals are unavailable", async () => {
    const adapterRead = vi.fn(async () =>
      JSON.stringify({
        folder: "Goals",
        template: "Goals/目标树.md",
      }),
    );
    const vault = {
      configDir: ".obsidian",
      adapter: { read: adapterRead },
    } as unknown as Vault;

    const settings = await resolveDailyNoteSettings(
      undefined,
      vault,
      {
        dailyFolder: "Daily",
        dailyTemplate: "Template/Daily.md",
      },
    );

    expect(adapterRead).toHaveBeenCalledWith(".obsidian/daily-notes.json");
    expect(settings).toEqual({
      folder: "Goals",
      format: "YYYY-MM-DD",
      template: "Goals/目标树.md",
      source: "obsidian",
    });
  });

  it("treats an enabled Daily Notes plugin with default options as native", async () => {
    const app = {
      internalPlugins: {
        getPluginById: vi.fn(() => ({
          enabled: true,
          instance: {
            options: {},
          },
        })),
      },
    } as unknown as App;
    const vault = {} as Vault;

    await expect(
      resolveDailyNoteSettings(app, vault, {
        dailyFolder: "Daily",
        dailyTemplate: "Template/Daily.md",
      }),
    ).resolves.toEqual({
      folder: "",
      format: "YYYY-MM-DD",
      template: "",
      source: "obsidian",
    });
  });
});
