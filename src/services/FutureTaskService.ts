import { normalizePath, type Vault } from "obsidian";
import { parseDailyEntries } from "../domain/dailyEntry";
import { extractFutureTaskDates } from "../domain/taskDates";
import type { DailyIndex } from "./DailyIndex";

export { extractFutureTaskDates } from "../domain/taskDates";

export interface FutureTaskItem {
  sourceDate: string;
  entryId: string;
  createdAt: string;
  body: string;
  targetDate: string;
}

export class FutureTaskService {
  constructor(
    private readonly vault: Vault,
    private readonly config: {
      dailyFolder: string;
      recognizeLegacyEntries?: boolean;
      index?: DailyIndex;
    },
  ) {}

  async listForDate(targetDate: string): Promise<FutureTaskItem[]> {
    if (this.config.index) {
      const snapshot = await this.config.index.snapshot();
      return [...(snapshot.futureByDate.get(targetDate) ?? [])];
    }
    const folder = normalizePath(this.config.dailyFolder);
    const files = this.vault
      .getFiles()
      .filter((file) => file.extension === "md" && file.path.startsWith(`${folder}/`));
    const items: FutureTaskItem[] = [];

    for (const file of files) {
      const entries = parseDailyEntries(await this.vault.cachedRead(file), {
        dateKey: file.basename,
        includeLegacy: this.config.recognizeLegacyEntries,
      });
      for (const entry of entries) {
        if (!extractFutureTaskDates(entry.body).includes(targetDate)) continue;
        items.push({
          sourceDate: file.basename,
          entryId: entry.entryId,
          createdAt: entry.createdAt,
          body: entry.body,
          targetDate,
        });
      }
    }
    return items.sort((first, second) => second.createdAt.localeCompare(first.createdAt));
  }
}
