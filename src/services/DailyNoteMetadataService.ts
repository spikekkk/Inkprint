import {
  normalizePath,
  TFile,
  type App,
  type EventRef,
  type TAbstractFile,
} from "obsidian";
import {
  DEFAULT_DAILY_NOTE_FORMAT,
  dailyDateKeyFromPath,
  formatDailyDate,
  renderDailyTemplate,
} from "./DailyNoteSettings";

interface DailyNoteMetadataConfig {
  dailyFolder: string;
  dailyFormat?: string;
  dailyTemplate?: string;
}

interface PropertyTypeManager {
  getAssignedWidget?: (property: string) => string | null;
}

const DATE_PROPERTY_NAME =
  /^(?:date|day|created|created_at|createdat|journal_date|journal-day|journalday|日期|创建日期|日记日期)$/iu;
const DATE_TOKEN =
  /\{\{\s*(?:date|time)(?:\s*:[^}]+)?\}\}|<%\s*tp\.(?:file\.creation_date|date\.now)\([^%]*\)\s*%>/iu;
const TEMPLATE_TOKEN =
  /\{\{\s*(?:date|time|title)(?:\s*:[^}]+)?\}\}|<%\s*tp\./giu;

export class DailyNoteMetadataService {
  private readonly eventRefs: EventRef[] = [];
  private readonly pending = new Map<string, Promise<void>>();

  constructor(
    private readonly app: App | undefined,
    private readonly config: DailyNoteMetadataConfig,
  ) {}

  startWatching(): void {
    if (!this.app || this.eventRefs.length > 0) return;
    const { vault, workspace } = this.app;
    if (typeof vault.on === "function") {
      this.eventRefs.push(
        vault.on("create", (file: TAbstractFile) => {
          if (file instanceof TFile) void this.ensureForFile(file);
        }),
      );
    }
    if (typeof workspace?.on === "function") {
      this.eventRefs.push(
        workspace.on("file-open", (file: TFile | null) => {
          if (file) void this.ensureForFile(file);
        }),
      );
      const active = workspace.getActiveFile?.();
      if (active) void this.ensureForFile(active);
    }
  }

  dispose(): void {
    for (const ref of this.eventRefs) {
      this.app?.vault?.offref?.(ref);
      this.app?.workspace?.offref?.(ref);
    }
    this.eventRefs.length = 0;
    this.pending.clear();
  }

  async ensureForFile(file: TFile): Promise<void> {
    const dateKey = dailyDateKeyFromPath(file.path, {
      folder: this.config.dailyFolder,
      format: this.config.dailyFormat ?? DEFAULT_DAILY_NOTE_FORMAT,
    });
    if (!dateKey) return;
    await this.normalizeFile(file, dateKey, false);
  }

  async normalizeFile(
    file: TFile,
    dateKey: string,
    useTemplate: boolean,
  ): Promise<void> {
    const key = `${file.path}:${dateKey}:${useTemplate ? "template" : "basic"}`;
    const existing = this.pending.get(key);
    if (existing) return existing;
    const task = this.applyNormalization(file, dateKey, useTemplate).finally(
      () => this.pending.delete(key),
    );
    this.pending.set(key, task);
    return task;
  }

  private async applyNormalization(
    file: TFile,
    dateKey: string,
    useTemplate: boolean,
  ): Promise<void> {
    const app = this.app;
    if (!app || typeof app.vault?.cachedRead !== "function") return;
    const markdown = await app.vault.cachedRead(file);
    const frontmatterValues = frontmatterBlockValues(markdown);
    const rendered = renderTemplaterExpressions(
      markdown,
      dateKey,
      frontmatterValues,
    );
    if (rendered !== markdown && typeof app.vault.modify === "function") {
      await app.vault.modify(file, rendered);
    }

    const fileManager = app.fileManager;
    if (typeof fileManager?.processFrontMatter !== "function") return;
    const rules = useTemplate ? await this.templateDateRules() : new Map<string, string>();
    if (rules.size === 0 && !/^---\r?\n/.test(markdown)) return;

    await fileManager.processFrontMatter(
      file,
      (frontmatter: Record<string, unknown>) => {
        for (const [property, rawValue] of rules) {
          const nextValue = this.resolveTemplateValue(
            property,
            rawValue,
            dateKey,
            frontmatterValues,
          );
          if (nextValue !== null && frontmatter[property] !== nextValue) {
            frontmatter[property] = nextValue;
          }
        }

        for (const [property, value] of Object.entries(frontmatter)) {
          if (!this.isDateProperty(property, String(value ?? ""))) continue;
          const nextValue = this.valueForProperty(property, dateKey);
          const widget = this.assignedWidget(property);
          const canonicalProperty =
            DATE_PROPERTY_NAME.test(property) ||
            widget === "date" ||
            widget === "datetime";
          if (
            value !== nextValue &&
            (isEmptyValue(value) || canonicalProperty)
          ) {
            frontmatter[property] = nextValue;
          }
        }
      },
    );
  }

  private async templateDateRules(): Promise<Map<string, string>> {
    const templatePath = normalizePath(this.config.dailyTemplate?.trim() ?? "");
    if (!templatePath || !this.app) return new Map();
    const template = this.app.vault.getFileByPath(templatePath);
    if (!template) return new Map();
    const markdown = await this.app.vault.cachedRead(template);
    const rules = new Map<string, string>();
    for (const [property, rawValue] of frontmatterScalars(markdown)) {
      if (this.isDateProperty(property, rawValue)) {
        rules.set(property, rawValue);
      }
    }
    return rules;
  }

  private resolveTemplateValue(
    property: string,
    rawValue: string,
    dateKey: string,
    frontmatterValues: ReadonlyMap<string, string>,
  ): string | null {
    const value = stripYamlQuotes(rawValue.trim());
    const assignedWidget = this.assignedWidget(property);
    const canonicalDateProperty =
      DATE_PROPERTY_NAME.test(property) ||
      assignedWidget === "date" ||
      assignedWidget === "datetime";
    if (canonicalDateProperty) {
      return this.valueForProperty(property, dateKey);
    }
    if (TEMPLATE_TOKEN.test(value)) {
      TEMPLATE_TOKEN.lastIndex = 0;
      const legacyRendered = renderDailyTemplate(value, dateKey, dateKey);
      return renderTemplaterExpressions(
        legacyRendered,
        dateKey,
        frontmatterValues,
      );
    }
    TEMPLATE_TOKEN.lastIndex = 0;
    return null;
  }

  private isDateProperty(property: string, rawValue: string): boolean {
    if (DATE_PROPERTY_NAME.test(property)) return true;
    if (DATE_TOKEN.test(rawValue)) return true;
    const widget = this.assignedWidget(property);
    return widget === "date" || widget === "datetime";
  }

  private assignedWidget(property: string): string | null {
    const manager = (
      this.app as unknown as {
        metadataTypeManager?: PropertyTypeManager;
      }
    )?.metadataTypeManager;
    return typeof manager?.getAssignedWidget === "function"
      ? manager.getAssignedWidget(property)
      : null;
  }

  private valueForProperty(property: string, dateKey: string): string {
    return this.assignedWidget(property) === "datetime"
      ? `${dateKey}T00:00:00`
      : dateKey;
  }
}

function frontmatterScalars(markdown: string): Map<string, string> {
  const properties = new Map<string, string>();
  const normalized = markdown.replace(/\r\n?/g, "\n");
  if (!normalized.startsWith("---\n")) return properties;
  const end = normalized.indexOf("\n---", 4);
  if (end === -1) return properties;
  const frontmatter = normalized.slice(4, end);
  for (const line of frontmatter.split("\n")) {
    const match = /^([^\s:#][^:]*):(?:\s*(.*))?$/u.exec(line);
    if (!match) continue;
    properties.set(match[1].trim(), match[2]?.trim() ?? "");
  }
  return properties;
}

function stripYamlQuotes(value: string): string {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}

function frontmatterBlockValues(markdown: string): Map<string, string> {
  const properties = new Map<string, string>();
  const normalized = markdown.replace(/\r\n?/g, "\n");
  if (!normalized.startsWith("---\n")) return properties;
  const end = normalized.indexOf("\n---", 4);
  if (end === -1) return properties;
  const lines = normalized.slice(4, end).split("\n");
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^([^\s:#][^:]*):(?:\s*(.*))?$/u.exec(lines[index]);
    if (!match) continue;
    const property = match[1].trim();
    const rawValue = match[2]?.trim() ?? "";
    if (!/^[|>][+-]?$/u.test(rawValue)) {
      properties.set(property, stripYamlQuotes(rawValue));
      continue;
    }
    const block: string[] = [];
    let cursor = index + 1;
    for (; cursor < lines.length; cursor += 1) {
      if (!/^(?: {2,}|\t)/u.test(lines[cursor])) break;
      block.push(lines[cursor].replace(/^(?: {1,2}|\t)/u, ""));
    }
    properties.set(property, block.join("\n").trimEnd());
    index = cursor - 1;
  }
  return properties;
}

function renderTemplaterExpressions(
  markdown: string,
  dateKey: string,
  frontmatterValues: ReadonlyMap<string, string>,
): string {
  return markdown.replace(/<%\s*([\s\S]*?)\s*%>/gu, (match, expression: string) => {
    const source = expression.trim();
    const creation = /^tp\.file\.creation_date\(\s*(['"])(.*?)\1\s*\)$/u.exec(
      source,
    );
    if (creation) return formatDailyDate(dateKey, creation[2]);

    const dateNow =
      /^tp\.date\.now\(\s*(['"])(.*?)\1(?:\s*,\s*(.+?))?\s*\)$/u.exec(source);
    if (dateNow) {
      return formatDailyDate(
        dateKey,
        dateNow[2],
        parseTemplaterOffset(dateNow[3]),
      );
    }

    if (/^tp\.file\.title$/u.test(source)) return dateKey;

    const frontmatter = /^tp\.frontmatter\.([^\s)]*)$/u.exec(source);
    if (frontmatter) return frontmatterValues.get(frontmatter[1]) ?? "";
    return match;
  });
}

function parseTemplaterOffset(raw: string | undefined): number | string | undefined {
  if (!raw?.trim()) return undefined;
  const value = stripYamlQuotes(raw.trim());
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : value;
}
