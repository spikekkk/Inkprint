import { describe, expect, it, vi } from "vitest";
import type { Vault } from "obsidian";
import { LongformService } from "../src/services/LongformService";

describe("LongformService", () => {
  it("creates a Markdown document with source metadata and a stable block", async () => {
    const create = vi.fn(async (_path: string, _data: string) => ({
      path: "Longform/为什么我想重做每日记录.md",
    }));
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => null),
      createFolder: vi.fn(async () => undefined),
      create,
    } as unknown as Vault;
    const service = new LongformService(vault, { longformFolder: "Longform" });

    const result = await service.create({
      title: "为什么我想重做每日记录",
      body: "真正有用的记录，不需要先填完一张表。",
      sourceEntryId: "entry-20261115-101500-a1b2",
      journalDay: "2026-11-15",
    });

    expect(create).toHaveBeenCalledWith(
      "Longform/为什么我想重做每日记录.md",
      expect.stringContaining("source-entry-id: entry-20261115-101500-a1b2"),
    );
    expect(create.mock.calls[0]?.[1]).toContain("^source");
    expect(result.link).toBe(
      "[[Longform/为什么我想重做每日记录#^source|为什么我想重做每日记录]]",
    );
  });

  it("creates a blank longform note for deep writing", async () => {
    const create = vi.fn(async (path: string, _data: string) => ({ path }));
    const vault = {
      getFileByPath: vi.fn(() => null),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      create,
    } as unknown as Vault;
    const service = new LongformService(vault, { longformFolder: "Longform" });

    await service.create({
      title: "空白长文",
      body: "",
      sourceEntryId: "entry-source",
      journalDay: "2026-11-15",
    });

    expect(create).toHaveBeenCalledWith(
      "Longform/空白长文.md",
      expect.stringContaining("# 空白长文"),
    );
  });

  it("uses the selected folder and applies its Template.md", async () => {
    const template = { path: "Essays/Template.md" };
    const create = vi.fn(async (_path: string, _data: string) => ({ path: "Essays/新文章.md" }));
    const vault = {
      getFileByPath: vi.fn((path: string) => (path === "Essays/Template.md" ? template : null)),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      createFolder: vi.fn(async () => undefined),
      cachedRead: vi.fn(async () => "# {{title}}\n\n{{body}}\n\n## 补充\n"),
      create,
    } as unknown as Vault;
    const service = new LongformService(vault, { longformFolder: "Longform" });

    await service.create({
      title: "新文章",
      body: "正文内容",
      sourceEntryId: "entry-source",
      journalDay: "2026-11-19",
      folder: "Essays",
    });

    expect(create.mock.calls[0]?.[0]).toBe("Essays/新文章.md");
    expect(create.mock.calls[0]?.[1]).toContain("# 新文章");
    expect(create.mock.calls[0]?.[1]).toContain("正文内容");
    expect(create.mock.calls[0]?.[1]).toContain("## 补充");
  });

  it("keeps dollar replacement sequences literal in titles and bodies", async () => {
    const template = { path: "Essays/Template.md" };
    const create = vi.fn(async (path: string, _data: string) => ({ path }));
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === "Essays/Template.md" ? template : null,
      ),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      cachedRead: vi.fn(async () => "# {{title}}\n\n{{body}}\n"),
      create,
    } as unknown as Vault;
    const service = new LongformService(vault, { longformFolder: "Longform" });
    const title = "预算 $&";
    const body = "价格是 $&，引用是 $'，前缀是 $`，美元符号是 $$";

    await service.create({
      title,
      body,
      sourceEntryId: "entry-source",
      journalDay: "2026-11-19",
      folder: "Essays",
    });

    const markdown = String(create.mock.calls[0]?.[1] ?? "");
    expect(markdown).toContain("# 预算 $&");
    expect(markdown).toContain(body);
    expect(markdown).not.toContain("{{body}}");
  });

  it("preserves template properties and formats native date placeholders", async () => {
    const template = { path: "Essays/Template.md" };
    const create = vi.fn(async (path: string, _data: string) => ({ path }));
    const vault = {
      getFileByPath: vi.fn((path: string) =>
        path === "Essays/Template.md" ? template : null,
      ),
      getAbstractFileByPath: vi.fn(() => ({ children: [] })),
      cachedRead: vi.fn(async () =>
        [
          "---",
          "tags:",
          "  - essay",
          "status: draft",
          "created: {{date}}",
          "title: 模板占位标题",
          "---",
          "# {{title}}",
          "",
          "{{date:YYYY/MM/DD}}",
          "",
          "{{body}}",
        ].join("\n"),
      ),
      create,
    } as unknown as Vault;
    const service = new LongformService(vault, { longformFolder: "Longform" });

    await service.create({
      title: "保留属性",
      body: "正文",
      sourceEntryId: "entry-source",
      journalDay: "2026-11-19",
      folder: "Essays",
    });

    const markdown = String(create.mock.calls[0]?.[1] ?? "");
    expect(markdown).toMatch(/^---\n/u);
    expect(markdown).toContain("tags:\n  - essay");
    expect(markdown).toContain("status: draft");
    expect(markdown).toContain("created: 2026-11-19");
    expect(markdown).toContain('title: "保留属性"');
    expect(markdown).not.toContain("模板占位标题");
    expect(markdown).toContain("# 保留属性");
    expect(markdown).toContain("2026/11/19");
    expect(markdown).toContain("source-entry-id: entry-source");
    expect(markdown).toContain("journal-day: 2026-11-19");
  });
});
