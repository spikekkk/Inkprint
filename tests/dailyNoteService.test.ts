import { describe, expect, it, vi } from "vitest";
import type { App, TFile, Vault } from "obsidian";
import { DailyNoteService } from "../src/services/DailyNoteService";
import {
  dailyDateKeyFromPath,
  dailyNotePathForDate,
  resolveDailyNoteSettings,
} from "../src/services/DailyNoteSettings";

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
    expect(create).toHaveBeenCalledWith("Daily/2026-11-15.md", "");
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
    let markdown = [
      "- 10:15 #旧标签",
      "  旧内容",
      '  %% journal-meta: {"entryId":"entry-20261121-101500-a1b2","createdAt":"2026-11-21T10:15:00+08:00","kind":"note"} %%',
      "  ^entry-20261121-101500-a1b2",
      "",
    ].join("\n");
    const file = { path: "Daily/2026-11-21.md" };
    const process = vi.fn(async (_file, update: (value: string) => string) => {
      markdown = update(markdown);
      return markdown;
    });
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
    expect(markdown).toContain(
      "- 10:15 更新后的内容 #新标签 %% journal-meta:",
    );
    expect(markdown).not.toContain("- 10:15 #新标签\n");
    expect(markdown).toContain(" ^entry-20261121-101500-a1b2\n");
    expect(markdown).not.toContain("\n  %% journal-meta:");
    expect(markdown).not.toContain("\n  ^entry-");
  });

  it("reuses Obsidian Daily Notes settings, paths, and existing files", async () => {
    const existingFile = {
      path: "Goals/2026-11-21.md",
    } as TFile;
    const append = vi.fn(async () => undefined);
    const create = vi.fn();
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === existingFile.path ? existingFile : null,
      ),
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
          },
        })),
      },
    } as unknown as App;

    const settings = await resolveDailyNoteSettings(app, vault);
    expect(settings).not.toBeNull();
    const resolved = settings!;
    const service = new DailyNoteService(
      vault,
      {
        dailyFolder: resolved.folder,
        dailyHeading: "## 记录",
        dailyFormat: resolved.format,
        dailyTemplate: resolved.template,
      },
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
      }),
    );
    expect(create).not.toHaveBeenCalled();
    expect(append).toHaveBeenCalledWith(
      existingFile,
      expect.stringContaining("沿用原生日记"),
    );
  });

  it("creates a missing Daily note directly from Obsidian folder, template, and format settings", async () => {
    const template = { path: "Goals/目标树.md" } as TFile;
    const createdFile = { path: "Goals/2026/11/2026-11-22.md" } as TFile;
    const create = vi.fn(async () => createdFile);
    const append = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === template.path ? template : null,
      ),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      cachedRead: vi.fn(async () =>
        "# {{title}}\n\n{{date}}\n{{date:YYYY-MM-DD}}\n<% tp.file.creation_date(\"YYYY-MM-DD-dddd\") %>",
      ),
      create,
      append,
    } as unknown as Vault;
    const app = {
      internalPlugins: {
        getPluginById: vi.fn(() => ({
          enabled: true,
          instance: {
            options: {
              folder: "Goals",
              format: "YYYY/MM/YYYY-MM-DD",
              template: template.path,
            },
          },
        })),
      },
    } as unknown as App;
    const format = "YYYY/MM/YYYY-MM-DD";
    const settings = { folder: "Goals", format };

    expect(dailyNotePathForDate("2026-11-22", settings)).toBe(
      "Goals/2026/11/2026-11-22.md",
    );
    expect(
      dailyDateKeyFromPath("Goals/2026/11/2026-11-22.md", settings),
    ).toBe("2026-11-22");

    const resolved = await resolveDailyNoteSettings(app, vault);
    expect(resolved).not.toBeNull();
    const service = new DailyNoteService(vault, {
      dailyFolder: resolved!.folder,
      dailyHeading: "## 记录",
      dailyFormat: resolved!.format,
      dailyTemplate: resolved!.template,
    });
    await service.append("2026-11-22", {
      entryId: "entry-20261122-101500-a1b2",
      createdAt: "2026-11-22T10:15:00+08:00",
      body: "模板路径。",
      tags: [],
    });

    expect(create).toHaveBeenCalledWith(
      "Goals/2026/11/2026-11-22.md",
      "# 2026-11-22\n\n2026/11/2026-11-22\n2026-11-22\n<% tp.file.creation_date(\"YYYY-MM-DD-dddd\") %>",
    );
    expect(append).toHaveBeenCalledWith(
      createdFile,
      expect.stringContaining("模板路径。"),
    );
  });

  it("leaves an existing Daily note and its date properties untouched", async () => {
    const template = { path: "Goals/目标树.md" } as TFile;
    const existingFile = { path: "Goals/2026-11-21.md" } as TFile;
    const append = vi.fn(async () => undefined);
    const modify = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn((path: string) => {
        if (path === template.path) return template;
        if (path === existingFile.path) return existingFile;
        return null;
      }),
      cachedRead: vi.fn(async (file: TFile) =>
        file === template
          ? "---\ndate: {{date}}\n---\n# 模板"
          : "---\ndate:\n---\n# 已有日记",
      ),
      modify,
      append,
    } as unknown as Vault;
    const service = new DailyNoteService(
      vault,
      {
        dailyFolder: "Goals",
        dailyHeading: "## 记录",
        dailyFormat: "YYYY-MM-DD",
        dailyTemplate: template.path,
      },
    );

    await service.append("2026-11-21", {
      entryId: "entry-20261121-101500-a1b2",
      createdAt: "2026-11-21T10:15:00+08:00",
      body: "保留已有日记。",
      tags: [],
    });

    expect(modify).not.toHaveBeenCalled();
    expect(append).toHaveBeenCalledWith(
      existingFile,
      expect.stringContaining("保留已有日记。"),
    );
  });

  it("fails instead of creating a blank note when the configured template is missing", async () => {
    const create = vi.fn(async () => ({ path: "Goals/2026-11-22.md" }));
    const append = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      create,
      append,
    } as unknown as Vault;
    const service = new DailyNoteService(vault, {
      dailyFolder: "Goals",
      dailyHeading: "## 记录",
      dailyFormat: "YYYY-MM-DD",
      dailyTemplate: "Goals/missing.md",
    });

    await expect(
      service.append("2026-11-22", {
        entryId: "entry-20261122-101500-a1b2",
        createdAt: "2026-11-22T10:15:00+08:00",
        body: "模板缺失时不创建空文件。",
        tags: [],
      }),
    ).rejects.toThrow(/missing\.md/u);
    expect(create).not.toHaveBeenCalled();
  });

  it("reads Obsidian's daily-notes.json when internals are unavailable", async () => {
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

    const settings = await resolveDailyNoteSettings(undefined, vault);

    expect(adapterRead).toHaveBeenCalledWith(".obsidian/daily-notes.json");
    expect(settings).toEqual({
      folder: "Goals",
      format: "YYYY-MM-DD",
      template: "Goals/目标树.md",
    });
  });

  it("uses Inkprint's own folder when Obsidian Daily Notes is disabled", async () => {
    const app = {
      internalPlugins: {
        getPluginById: vi.fn(() => ({
          enabled: false,
          instance: {
            options: {
              folder: "Goals",
              template: "Goals/目标树.md",
            },
          },
        })),
      },
    } as unknown as App;
    const vault = {} as Vault;

    await expect(
      resolveDailyNoteSettings(app, vault),
    ).resolves.toEqual({
      folder: "Inkprint",
      format: "YYYY-MM-DD",
      template: "",
    });
  });

  it("uses the custom Inkprint fallback folder when Obsidian is not configured", async () => {
    const vault = {} as Vault;

    await expect(
      resolveDailyNoteSettings(undefined, vault, {
        dailyFolder: "Journal",
        dailyTemplate: "",
      }),
    ).resolves.toEqual({
      folder: "Journal",
      format: "YYYY-MM-DD",
      template: "",
    });
  });

  it("auto-creates the Inkprint fallback directory and daily note on first save", async () => {
    const createdFile = { path: "Inkprint/2026-11-22.md" };
    const createFolder = vi.fn(async () => undefined);
    const create = vi.fn(async () => createdFile);
    const append = vi.fn(async () => undefined);
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => null),
      createFolder,
      create,
      append,
    } as unknown as Vault;
    const settings = await resolveDailyNoteSettings(undefined, vault);
    expect(settings).toEqual({
      folder: "Inkprint",
      format: "YYYY-MM-DD",
      template: "",
    });
    const service = new DailyNoteService(vault, {
      dailyFolder: settings!.folder,
      dailyHeading: "",
      dailyFormat: settings!.format,
      dailyTemplate: settings!.template,
    });

    await service.append("2026-11-22", {
      entryId: "entry-20261122-101500-a1b2",
      createdAt: "2026-11-22T10:15:00+08:00",
      body: "自动建立专属日记目录。",
      tags: [],
    });

    expect(createFolder).toHaveBeenCalledWith("Inkprint");
    expect(create).toHaveBeenCalledWith("Inkprint/2026-11-22.md", "");
    expect(append).toHaveBeenCalledWith(
      createdFile,
      expect.stringContaining("自动建立专属日记目录。"),
    );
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
      resolveDailyNoteSettings(app, vault),
    ).resolves.toEqual({
      folder: "",
      format: "YYYY-MM-DD",
      template: "",
    });
  });
});
