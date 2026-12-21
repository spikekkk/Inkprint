import { normalizePath, type Vault } from "obsidian";
import { parseDailyEntries } from "../domain/dailyEntry";
import { extractRelationTargets } from "../domain/references";
import type { RelationTarget } from "../domain/types";
import type { DailyIndex } from "./DailyIndex";

export interface RelationSource {
  day: string;
  entryId: string;
  createdAt: string;
  text: string;
}

export interface RelationItem extends RelationSource {
  target: RelationTarget;
}

export class RelationIndex {
  private readonly referrers = new Map<string, RelationItem[]>();
  private readonly outgoing = new Map<string, RelationTarget[]>();
  private readonly sources = new Map<string, RelationSource>();

  constructor(
    sources: readonly RelationSource[],
    private readonly dailyIndex?: DailyIndex,
  ) {
    this.replace(sources);
  }

  private replace(sources: readonly RelationSource[]): void {
    this.referrers.clear();
    this.outgoing.clear();
    this.sources.clear();
    for (const source of sources) {
      this.sources.set(source.entryId, source);
      const targets = extractRelationTargets(source.text);
      this.outgoing.set(source.entryId, targets);
      for (const target of targets) {
        const key = targetKey(target);
        const items = this.referrers.get(key) ?? [];
        items.push({ ...source, target });
        this.referrers.set(key, items);
      }
    }
  }

  getReferrers(target: RelationTarget): readonly RelationItem[] {
    return this.referrers.get(targetKey(target)) ?? [];
  }

  getOutgoing(entryId: string): readonly RelationTarget[] {
    return this.outgoing.get(entryId) ?? [];
  }

  getSource(entryId: string): RelationSource | undefined {
    return this.sources.get(entryId);
  }

  async rebuild(
    vault: Vault,
    dailyFolder: string,
    recognizeLegacyEntries = true,
  ): Promise<void> {
    if (this.dailyIndex) {
      const snapshot = await this.dailyIndex.snapshot();
      this.replace(
        snapshot.entries.map(({ day, entry }) => ({
          day,
          entryId: entry.entryId,
          createdAt: entry.createdAt,
          text: entry.body,
        })),
      );
      return;
    }
    const folder = normalizePath(dailyFolder);
    const files = vault
      .getFiles()
      .filter((file) => file.extension === "md" && file.path.startsWith(`${folder}/`));
    const sources: RelationSource[] = [];

    for (const file of files) {
      const date = file.basename;
      const entries = parseDailyEntries(await vault.cachedRead(file), {
        dateKey: date,
        includeLegacy: recognizeLegacyEntries,
      });
      for (const entry of entries) {
        sources.push({
          day: date,
          entryId: entry.entryId,
          createdAt: entry.createdAt,
          text: entry.body,
        });
      }
    }
    this.replace(sources);
  }
}

export function buildRelationIndex(sources: readonly RelationSource[]): RelationIndex {
  return new RelationIndex(sources);
}

function targetKey(target: RelationTarget): string {
  return `${target.path}#^${target.blockId}`;
}
