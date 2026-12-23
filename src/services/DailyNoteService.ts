import { normalizePath, type TFile, type Vault } from "obsidian";
import {
  parseDailyEntries,
  replaceDailyEntry,
  serializeDailyEntry,
} from "../domain/dailyEntry";
import type { DailyEntry, DailyEntryInput } from "../domain/types";
import { t } from "../i18n";
import {
  dailyDateKeyFromPath,
  dailyNotePathForDate,
  renderDailyTemplate,
} from "./DailyNoteSettings";

export interface DailyNoteConfig {
  dailyFolder: string;
  dailyHeading: string;
  dailyFormat?: string;
  dailyTemplate?: string;
}

export class DailyNoteService {
  constructor(
    private readonly vault: Vault,
    private readonly config: DailyNoteConfig,
  ) {}

  async append(dateKey: string, input: DailyEntryInput): Promise<DailyEntry> {
    if (!input.body.trim()) {
      throw new Error("Cannot save an empty Daily entry.");
    }

    const file = await this.getOrCreateFile(dateKey);
    await this.vault.append(file, serializeDailyEntry(input));
    return { ...input, blockId: input.entryId };
  }

  async read(dateKey: string): Promise<string> {
    const file = this.findExistingFile(dateKey);
    return file ? this.vault.cachedRead(file) : "";
  }

  async update(
    dateKey: string,
    entryId: string,
    body: string,
  ): Promise<DailyEntry> {
    if (!body.trim()) {
      throw new Error(t("error.emptyEntry"));
    }
    const file = this.findExistingFile(dateKey);
    if (!file) throw new Error(t("error.dailyMissing"));
    const tags = Array.from(body.matchAll(/#([^\s#]+)/g), (match) => match[1]);
    const editedAt = localTimestamp(new Date());
    let updated: DailyEntry | undefined;

    await this.vault.process(file, (markdown) => {
      const next = replaceDailyEntry(markdown, entryId, body, tags, editedAt);
      updated = parseDailyEntries(next, {
        dateKey,
        includeLegacy: false,
      }).find((entry) => entry.entryId === entryId);
      return next;
    });

    if (!updated) throw new Error(t("error.entryReload"));
    return updated;
  }

  pathForDate(dateKey: string): string {
    return dailyNotePathForDate(dateKey, {
      folder: this.config.dailyFolder,
      format: this.config.dailyFormat ?? "YYYY-MM-DD",
    });
  }

  isDailyPath(path: string): boolean {
    return (
      dailyDateKeyFromPath(path, {
        folder: this.config.dailyFolder,
        format: this.config.dailyFormat ?? "YYYY-MM-DD",
      }) !== null
    );
  }

  async getOrCreateFile(dateKey: string): Promise<TFile> {
    const filePath = this.pathForDate(dateKey);
    const existing = this.vault.getFileByPath(filePath);
    if (existing) return existing;

    const content = await this.initialContent(dateKey, filePath);
    const parent = parentPath(filePath);
    await this.ensureFolder(parent);
    try {
      return await this.vault.create(filePath, content);
    } catch (error) {
      const concurrent = this.vault.getFileByPath(filePath);
      if (concurrent) return concurrent;
      throw error;
    }
  }

  private findExistingFile(dateKey: string): TFile | null {
    return this.vault.getFileByPath(this.pathForDate(dateKey));
  }

  private async initialContent(
    dateKey: string,
    filePath: string,
  ): Promise<string> {
    const templatePath = dailyTemplatePath(this.config.dailyTemplate);
    if (templatePath) {
      const template = this.vault.getFileByPath(templatePath);
      if (!template) {
        throw new Error(
          t("error.dailyTemplateMissing", { path: templatePath }),
        );
      }
      const title =
        filePath.split("/").at(-1)?.replace(/\.md$/i, "") ?? dateKey;
      return renderDailyTemplate(
        await this.vault.cachedRead(template),
        dateKey,
        title,
        this.config.dailyFormat,
      );
    }
    return "";
  }

  private async ensureFolder(path: string): Promise<void> {
    if (!path) return;
    const parts = path.split("/").filter(Boolean);
    let current = "";

    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      const existing = this.vault.getAbstractFileByPath(current);
      if (existing) {
        if (existing instanceof Object && "children" in existing) continue;
        throw new Error(`A file blocks the required folder path: ${current}`);
      }
      await this.vault.createFolder(current);
    }
  }
}

function parentPath(path: string): string {
  const normalized = normalizePath(path);
  const slash = normalized.lastIndexOf("/");
  return slash === -1 ? "" : normalized.slice(0, slash);
}

function dailyTemplatePath(value: string | undefined): string {
  const normalized = normalizePath(value?.trim() ?? "");
  if (!normalized) return "";
  return normalized.toLowerCase().endsWith(".md")
    ? normalized
    : `${normalized}.md`;
}

function localTimestamp(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const hours = String(Math.floor(Math.abs(offsetMinutes) / 60)).padStart(2, "0");
  const minutes = String(Math.abs(offsetMinutes) % 60).padStart(2, "0");
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 19);
  return `${local}${sign}${hours}:${minutes}`;
}
