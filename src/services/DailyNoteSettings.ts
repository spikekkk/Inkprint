import {
  moment as obsidianMoment,
  normalizePath,
  type App,
  type Vault,
} from "obsidian";
import type { Moment } from "moment";
import type { InkprintSettings } from "../settings/defaults";

const DAILY_NOTES_PLUGIN_ID = "daily-notes";
export const DEFAULT_DAILY_NOTE_FORMAT = "YYYY-MM-DD";
export const DEFAULT_INKPRINT_DAILY_FOLDER = "Inkprint";
type MomentFactory = (
  input?: Date | string,
  format?: string,
  strict?: boolean,
) => Moment;
const toMoment = obsidianMoment as unknown as MomentFactory;

export interface ResolvedDailyNoteSettings {
  folder: string;
  format: string;
  template: string;
}

interface DailyNotesPluginRecord {
  enabled?: boolean;
  instance?: Record<string, unknown>;
  options?: unknown;
  settings?: unknown;
}

interface InternalPluginManager {
  getPluginById?: (id: string) => unknown;
  plugins?: Map<string, unknown> | Record<string, unknown>;
}

type DailyNotesRuntime =
  | ResolvedDailyNoteSettings
  | "disabled"
  | null;

export async function resolveDailyNoteSettings(
  app: App | undefined,
  vault: Vault,
  fallback?: Pick<InkprintSettings, "dailyFolder" | "dailyTemplate">,
): Promise<ResolvedDailyNoteSettings> {
  const runtime = readRuntimeDailyNoteSettings(app);
  if (runtime === "disabled") return inkprintFallback(vault, fallback);
  if (runtime) return runtime;

  return (await readDailyNotesConfigFile(vault)) ??
    inkprintFallback(vault, fallback);
}

function inkprintFallback(
  vault: Vault,
  fallback?: Pick<InkprintSettings, "dailyFolder" | "dailyTemplate">,
): ResolvedDailyNoteSettings {
  const configuredTemplate = normalizeOptionalPath(
    fallback?.dailyTemplate ?? "",
  );
  return {
    folder:
      normalizeFolder(fallback?.dailyFolder ?? "") ||
      DEFAULT_INKPRINT_DAILY_FOLDER,
    format: DEFAULT_DAILY_NOTE_FORMAT,
    template:
      configuredTemplate &&
      typeof vault.getFileByPath === "function" &&
      vault.getFileByPath(configuredTemplate)
        ? configuredTemplate
        : "",
  };
}

export function dailyNotePathForDate(
  dateKey: string,
  settings: Pick<ResolvedDailyNoteSettings, "folder" | "format">,
): string {
  const date = dailyMoment(dateKey);
  const formatted = date.format(settings.format || DEFAULT_DAILY_NOTE_FORMAT);
  const fileName = formatted.toLowerCase().endsWith(".md")
    ? formatted
    : `${formatted}.md`;
  const folder = normalizeFolder(settings.folder);
  return normalizePath(folder ? `${folder}/${fileName}` : fileName);
}

export function formatDailyDate(
  dateKey: string,
  format: string,
  offset?: number | string,
): string {
  const date = dailyMoment(dateKey);
  if (typeof offset === "number" && Number.isFinite(offset)) {
    date.add(Math.round(offset), "days");
  } else if (typeof offset === "string") {
    const period = /^P([+-]?\d+)([YMWD])$/iu.exec(offset.trim());
    const amount = period ? Number(period[1]) : 0;
    switch (period?.[2].toUpperCase()) {
      case "Y":
        date.add(amount, "years");
        break;
      case "M":
        date.add(amount, "months");
        break;
      case "W":
        date.add(amount, "weeks");
        break;
      case "D":
        date.add(amount, "days");
        break;
      default:
        break;
    }
  }
  return date.format(format || DEFAULT_DAILY_NOTE_FORMAT);
}

export function dailyDateKeyFromPath(
  path: string,
  settings: Pick<ResolvedDailyNoteSettings, "folder" | "format">,
): string | null {
  const normalized = normalizePath(path);
  if (!normalized.toLowerCase().endsWith(".md")) return null;
  const folder = normalizeFolder(settings.folder);
  if (folder) {
    if (!normalized.startsWith(`${folder}/`)) return null;
  }
  const relative = folder ? normalized.slice(folder.length + 1) : normalized;
  const stem = relative.replace(/\.md$/i, "");
  const parsed = toMoment(
    stem,
    settings.format || DEFAULT_DAILY_NOTE_FORMAT,
    true,
  );
  if (parsed.isValid()) return parsed.format("YYYY-MM-DD");
  const embeddedDate = /(?:^|[^\d])(\d{4}-\d{2}-\d{2})(?:[^\d]|$)/u.exec(stem)?.[1];
  if (!embeddedDate) return null;
  const fallback = toMoment(embeddedDate, "YYYY-MM-DD", true);
  return fallback.isValid() ? fallback.format("YYYY-MM-DD") : null;
}

export function renderDailyTemplate(
  template: string,
  dateKey: string,
  title: string,
  dateFormat = DEFAULT_DAILY_NOTE_FORMAT,
): string {
  const now = new Date();
  const selected = new Date(`${dateKey}T12:00:00`);
  if (!Number.isNaN(selected.getTime())) {
    selected.setHours(
      now.getHours(),
      now.getMinutes(),
      now.getSeconds(),
      now.getMilliseconds(),
    );
  }
  const dateValue = Number.isNaN(selected.getTime()) ? now : selected;
  return template.replace(
    /\{\{\s*(date|time|title)\s*(?::([^}]+))?\}\}/giu,
    (_match, token: string, format: string | undefined) => {
      const normalized = token.toLowerCase();
      if (normalized === "title") return format === undefined ? title : _match;
      const pattern =
        format?.trim() ||
        (normalized === "date"
          ? dateFormat || DEFAULT_DAILY_NOTE_FORMAT
          : "HH:mm");
      return toMoment(dateValue).format(pattern);
    },
  );
}

function readRuntimeDailyNoteSettings(
  app: App | undefined,
): DailyNotesRuntime {
  const plugin = inspectDailyNotesPlugin(app);
  if (!plugin) return null;
  if (plugin.status === "disabled") return "disabled";
  const options =
    asRecord(plugin.record.instance?.options) ??
    asRecord(plugin.record.instance?.settings) ??
    asRecord(plugin.record.options) ??
    asRecord(plugin.record.settings);
  if (!options) return null;
  return normalizeResolvedSettings(options, true);
}

async function readDailyNotesConfigFile(
  vault: Vault,
): Promise<ResolvedDailyNoteSettings | null> {
  const configDir = vault.configDir?.trim();
  if (!configDir || typeof vault.adapter?.read !== "function") return null;
  try {
    const raw = await vault.adapter.read(
      normalizePath(`${configDir}/${DAILY_NOTES_PLUGIN_ID}.json`),
    );
    const parsed = asRecord(JSON.parse(raw));
    return parsed ? normalizeResolvedSettings(parsed, true) : null;
  } catch {
    return null;
  }
}

function normalizeResolvedSettings(
  options: Record<string, unknown>,
  allowDefault = false,
): ResolvedDailyNoteSettings | null {
  const hasDailyOption = ["folder", "format", "template"].some(
    (key) => typeof options[key] === "string",
  );
  if (!hasDailyOption && !allowDefault) return null;
  const format =
    typeof options.format === "string" && options.format.trim()
      ? options.format.trim()
      : DEFAULT_DAILY_NOTE_FORMAT;
  return {
    folder: normalizeFolder(
      typeof options.folder === "string" ? options.folder : "",
    ),
    format,
    template: normalizeOptionalPath(
      typeof options.template === "string" ? options.template : "",
    ),
  };
}

function inspectDailyNotesPlugin(
  app: App | undefined,
):
  | {
      status: "enabled" | "disabled";
      record: DailyNotesPluginRecord;
    }
  | null {
  if (!app) return null;
  const manager = (app as unknown as {
    internalPlugins?: InternalPluginManager;
  }).internalPlugins;
  if (!manager || typeof manager !== "object") return null;
  let plugin: unknown = null;
  if (typeof manager.getPluginById === "function") {
    plugin = manager.getPluginById(DAILY_NOTES_PLUGIN_ID);
  }
  if (!plugin) {
    const plugins = manager.plugins;
    if (plugins instanceof Map) plugin = plugins.get(DAILY_NOTES_PLUGIN_ID);
    else plugin = asRecord(plugins)?.[DAILY_NOTES_PLUGIN_ID] ?? null;
  }
  const record = asRecord(plugin);
  if (!record) return null;
  const dailyRecord = record as DailyNotesPluginRecord;
  if (dailyRecord.enabled === false) {
    return { status: "disabled", record: dailyRecord };
  }
  return { status: "enabled", record: dailyRecord };
}

function dailyMoment(dateKey: string): Moment {
  const parsed = toMoment(dateKey, "YYYY-MM-DD", true);
  if (parsed.isValid()) return parsed;
  return toMoment(new Date(`${dateKey}T12:00:00`));
}

function normalizeFolder(value: string): string {
  const trimmed = value.trim();
  return trimmed ? normalizePath(trimmed) : "";
}

function normalizeOptionalPath(value: string): string {
  const trimmed = value.trim();
  return trimmed ? normalizePath(trimmed) : "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
