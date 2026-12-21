import {
  normalizePath,
  type EventRef,
  type TAbstractFile,
  type TFile,
  type Vault,
} from "obsidian";
import { parseDailyEntries } from "../domain/dailyEntry";
import { extractFutureTaskDates } from "../domain/taskDates";
import type { DailyEntry } from "../domain/types";
import {
  extractDailyCheckboxes,
  type CheckboxCandidate,
  type DailyCheckbox,
} from "./CheckboxService";
import {
  dailyDateKeyFromPath,
  dailyNotePathForDate,
} from "./DailyNoteSettings";

export interface DailyFileRecord {
  path: string;
  day: string;
  markdown: string;
  entries: DailyEntry[];
  checkboxes: DailyCheckbox[];
  mtime?: number;
  size?: number;
}

export interface IndexedDailyEntry {
  day: string;
  filePath: string;
  entry: DailyEntry;
}

export interface IndexedStatsEntry {
  date: string;
  body: string;
  tags: string[];
}

export interface IndexedFutureTask {
  sourceDate: string;
  entryId: string;
  createdAt: string;
  body: string;
  targetDate: string;
}

export interface DailyIndexSnapshot {
  records: readonly DailyFileRecord[];
  entries: readonly IndexedDailyEntry[];
  checkboxes: readonly CheckboxCandidate[];
  stats: readonly IndexedStatsEntry[];
  futureByDate: ReadonlyMap<string, readonly IndexedFutureTask[]>;
}

export interface DailyIndexConfig {
  dailyFolder: string;
  dailyFormat?: string;
  recognizeLegacyEntries?: boolean;
  concurrency?: number;
}

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

export class DailyIndex {
  private readonly cache = new Map<string, DailyFileRecord>();
  private readonly eventRefs: EventRef[] = [];
  private snapshotCache: DailyIndexSnapshot | null = null;
  private pendingSnapshot: Promise<DailyIndexSnapshot> | null = null;
  private generation = 0;
  private readonly invalidatedDuringLoad = new Set<string>();

  constructor(
    private readonly vault: Vault,
    private readonly config: DailyIndexConfig,
  ) {
    this.registerVaultEvents();
  }

  async snapshot(): Promise<DailyIndexSnapshot> {
    if (this.snapshotCache) return this.snapshotCache;
    if (!this.pendingSnapshot) {
      this.pendingSnapshot = this.buildSnapshot().finally(() => {
        this.pendingSnapshot = null;
      });
    }
    return this.pendingSnapshot;
  }

  invalidatePath(path: string): void {
    const normalized = normalizePath(path);
    this.cache.delete(normalized);
    this.snapshotCache = null;
    this.generation += 1;
    this.invalidatedDuringLoad.add(normalized);
  }

  invalidateDay(day: string): void {
    this.invalidatePath(
      dailyNotePathForDate(day, {
        folder: this.config.dailyFolder,
        format: this.config.dailyFormat ?? "YYYY-MM-DD",
      }),
    );
  }

  refresh(): void {
    this.cache.clear();
    this.snapshotCache = null;
    this.generation += 1;
  }

  dispose(): void {
    if (typeof this.vault.offref === "function") {
      this.eventRefs.forEach((ref) => this.vault.offref(ref));
    }
    this.eventRefs.length = 0;
    this.cache.clear();
    this.snapshotCache = null;
  }

  private async buildSnapshot(): Promise<DailyIndexSnapshot> {
    while (true) {
      const generation = this.generation;
      const files = this.dailyFiles();
      const next = new Map<string, DailyFileRecord>();
      let cursor = 0;
      const concurrency = Math.max(
        1,
        Math.min(this.config.concurrency ?? 12, files.length || 1),
      );
      const workers = Array.from({ length: concurrency }, async () => {
        while (cursor < files.length) {
          const file = files[cursor];
          cursor += 1;
          const cached = this.cache.get(file.path);
          if (cached && this.isFresh(cached, file)) {
            next.set(file.path, cached);
            continue;
          }
          const markdown = await this.vault.cachedRead(file);
          next.set(file.path, this.parseRecord(file, markdown));
        }
      });
      await Promise.all(workers);

      if (generation === this.generation) {
        this.cache.clear();
        next.forEach((record, path) => this.cache.set(path, record));
        this.invalidatedDuringLoad.clear();
        this.snapshotCache = this.deriveSnapshot(
          [...this.cache.values()].sort((first, second) =>
            first.path.localeCompare(second.path),
          ),
        );
        return this.snapshotCache;
      }

      next.forEach((record, path) => {
        if (!this.invalidatedDuringLoad.has(path)) this.cache.set(path, record);
      });
      this.invalidatedDuringLoad.clear();
    }
  }

  private deriveSnapshot(records: readonly DailyFileRecord[]): DailyIndexSnapshot {
    const entries: IndexedDailyEntry[] = [];
    const checkboxes: CheckboxCandidate[] = [];
    const stats: IndexedStatsEntry[] = [];
    const futureByDate = new Map<string, IndexedFutureTask[]>();

    for (const record of records) {
      for (const checkbox of record.checkboxes) {
        checkboxes.push({
          ...checkbox,
          date: record.day,
          filePath: record.path,
        });
      }
      for (const entry of record.entries) {
        entries.push({ day: record.day, filePath: record.path, entry });
        if (DATE_KEY.test(record.day)) {
          stats.push({
            date: record.day,
            body: entry.body,
            tags: entry.tags,
          });
        }
        for (const targetDate of extractFutureTaskDates(entry.body)) {
          const items = futureByDate.get(targetDate) ?? [];
          items.push({
            sourceDate: record.day,
            entryId: entry.entryId,
            createdAt: entry.createdAt,
            body: entry.body,
            targetDate,
          });
          futureByDate.set(targetDate, items);
        }
      }
    }

    futureByDate.forEach((items) => {
      items.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
    });

    return {
      records,
      entries,
      checkboxes,
      stats,
      futureByDate,
    };
  }

  private parseRecord(file: TFile, markdown: string): DailyFileRecord {
    const day =
      dailyDateKeyFromPath(file.path, {
        folder: this.config.dailyFolder,
        format: this.config.dailyFormat ?? "YYYY-MM-DD",
      }) ?? file.basename;
    return {
      path: file.path,
      day,
      markdown,
      entries: parseDailyEntries(markdown, {
        dateKey: day,
        includeLegacy: this.config.recognizeLegacyEntries,
      }),
      checkboxes: extractDailyCheckboxes(markdown),
      mtime: file.stat?.mtime,
      size: file.stat?.size,
    };
  }

  private isFresh(record: DailyFileRecord, file: TFile): boolean {
    return record.mtime === file.stat?.mtime && record.size === file.stat?.size;
  }

  private dailyFiles(): TFile[] {
    const folder = normalizePath(this.config.dailyFolder);
    return this.vault
      .getFiles()
      .filter(
        (file) =>
          file.extension === "md" &&
          (!folder ||
            file.path === folder ||
            file.path.startsWith(`${folder}/`)) &&
          dailyDateKeyFromPath(file.path, {
            folder,
            format: this.config.dailyFormat ?? "YYYY-MM-DD",
          }) !== null,
      )
      .sort((first, second) => first.path.localeCompare(second.path));
  }

  private registerVaultEvents(): void {
    if (typeof this.vault.on !== "function") return;
    const invalidateFile = (file: TAbstractFile) => {
      if (this.isDailyPath(file.path)) this.invalidatePath(file.path);
    };
    this.eventRefs.push(
      this.vault.on("modify", invalidateFile),
      this.vault.on("create", invalidateFile),
      this.vault.on("delete", invalidateFile),
      this.vault.on("rename", (file, oldPath) => {
        if (this.isDailyPath(oldPath)) this.invalidatePath(oldPath);
        invalidateFile(file);
      }),
    );
  }

  private isDailyPath(path: string): boolean {
    return (
      dailyDateKeyFromPath(path, {
        folder: this.config.dailyFolder,
        format: this.config.dailyFormat ?? "YYYY-MM-DD",
      }) !== null
    );
  }
}
