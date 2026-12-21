import { describe, expect, it, vi } from "vitest";
import { TFile, TFolder, type Vault } from "obsidian";
import { serializeDailyEntry } from "../src/domain/dailyEntry";
import { CheckboxService } from "../src/services/CheckboxService";
import { DailyIndex } from "../src/services/DailyIndex";
import { FutureTaskService } from "../src/services/FutureTaskService";
import { StatsService } from "../src/services/StatsService";

describe("DailyIndex", () => {
  it("shares one file scan across stats, checkboxes and future tasks", async () => {
    const files = [
      file("Daily/2026-12-18.md", 1),
      file("Daily/2026-12-19.md", 1),
      file("Daily/2026-12-20.md", 1),
    ];
    const contents = new Map([
      [
        files[0].path,
        [
          serializeDailyEntry({
            entryId: "entry-20261218-100000-a1b2",
            createdAt: "2026-12-18T10:00:00+08:00",
            body: "周五整理读书笔记 @2026-12-25",
            tags: ["读书"],
          }).trimEnd(),
          "- [ ] 给房间换一束花 @2026-12-23",
        ].join("\n\n"),
      ],
      [
        files[1].path,
        serializeDailyEntry({
          entryId: "entry-20261219-100000-c3d4",
          createdAt: "2026-12-19T10:00:00+08:00",
          body: "准备下周的计划",
          tags: ["计划"],
        }).trimEnd(),
      ],
      [files[2].path, ""],
    ]);
    const cachedRead = vi.fn(async (target: TFile) => contents.get(target.path) ?? "");
    const dailyFolder = Object.assign(new TFolder(), {
      path: "Daily",
      name: "Daily",
      children: files,
      isRoot: () => false,
    });
    const vault = {
      getAbstractFileByPath: vi.fn((path: string) =>
        path === "Daily" ? dailyFolder : null,
      ),
      cachedRead,
    } as unknown as Vault;
    const index = new DailyIndex(vault, { dailyFolder: "Daily" });

    const stats = new StatsService(vault, { dailyFolder: "Daily", index });
    const checkboxes = new CheckboxService(vault, {
      dailyFolder: "Daily",
      dailyHeading: "## 任务",
      index,
    });
    const futureTasks = new FutureTaskService(vault, {
      dailyFolder: "Daily",
      index,
    });

    const [entries, tasks, due] = await Promise.all([
      stats.load(),
      checkboxes.listSources(),
      futureTasks.listForDate("2026-12-25"),
    ]);

    expect(entries).toHaveLength(2);
    expect(tasks).toHaveLength(1);
    expect(due).toHaveLength(1);
    expect(due[0].entryId).toBe("entry-20261218-100000-a1b2");
    expect(cachedRead).toHaveBeenCalledTimes(3);

    await stats.load();
    await checkboxes.listSources();
    await futureTasks.listForDate("2026-12-25");
    expect(cachedRead).toHaveBeenCalledTimes(3);
  });

  it("re-reads only the diary invalidated by a Vault change", async () => {
    const first = file("Daily/2026-12-19.md", 1);
    const second = file("Daily/2026-12-20.md", 1);
    const contents = new Map([
      [first.path, "第一天"],
      [second.path, "第二天"],
    ]);
    const handlers = new Map<string, (file: TFile, oldPath?: string) => void>();
    const cachedRead = vi.fn(async (target: TFile) => contents.get(target.path) ?? "");
    const dailyFolder = Object.assign(new TFolder(), {
      path: "Daily",
      name: "Daily",
      children: [first, second],
      isRoot: () => false,
    });
    const vault = {
      getAbstractFileByPath: vi.fn((path: string) =>
        path === "Daily" ? dailyFolder : null,
      ),
      cachedRead,
      on: vi.fn((name: string, handler: (file: TFile, oldPath?: string) => void) => {
        handlers.set(name, handler);
        return { name };
      }),
      offref: vi.fn(),
    } as unknown as Vault;
    const index = new DailyIndex(vault, { dailyFolder: "Daily" });

    await index.snapshot();
    expect(cachedRead).toHaveBeenCalledTimes(2);

    contents.set(first.path, "第一天 · 已修改");
    Object.assign(first, { stat: { mtime: 2, size: 18 } });
    handlers.get("modify")?.(first);

    const snapshot = await index.snapshot();
    expect(snapshot.records.find((record) => record.path === first.path)?.markdown).toBe(
      "第一天 · 已修改",
    );
    expect(cachedRead).toHaveBeenCalledTimes(3);
    expect(cachedRead.mock.calls.filter(([target]) => target.path === second.path)).toHaveLength(1);
    index.dispose();
    expect((vault as unknown as { offref: ReturnType<typeof vi.fn> }).offref).toHaveBeenCalledTimes(4);
  });
});

function file(path: string, mtime: number): TFile {
  const name = path.split("/").pop() ?? path;
  return Object.assign(new TFile(), {
    path,
    basename: name.replace(/\.md$/, ""),
    extension: "md",
    stat: { mtime, size: 100 },
  });
}
