import { normalizePath, type TFile, type Vault } from "obsidian";
import { t } from "../i18n";
import { renderDailyTemplate } from "./DailyNoteSettings";
import { listMarkdownFilesInFolder } from "./VaultFiles";

export interface LongformInput {
  title: string;
  body: string;
  sourceEntryId: string;
  journalDay: string;
  folder?: string;
}

export interface LongformResult {
  path: string;
  link: string;
  blockId: string;
}

export class LongformService {
  constructor(
    private readonly vault: Vault,
    private readonly config: { longformFolder: string },
  ) {}

  async create(input: LongformInput): Promise<LongformResult> {
    const title = input.title.trim();
    if (!title) throw new Error("Longform title is required.");

    const folder = normalizePath(input.folder?.trim() || this.config.longformFolder);
    await this.ensureFolder(folder);
    const baseName = sanitizeFileName(title);
    const path = await this.findAvailablePath(folder, baseName);
    const blockId = "source";
    const template = this.findTemplate(folder);
    const templateParts = template
      ? splitFrontmatter(await this.vault.cachedRead(template))
      : { frontmatter: null, body: "" };
    const templateFrontmatter =
      templateParts.frontmatter === null
        ? null
        : renderDailyTemplate(
            templateParts.frontmatter,
            input.journalDay,
            title,
          );
    const body = templateParts.body
      ? renderTemplate(templateParts.body, title, input.body.trim(), input)
      : `# ${title}\n\n${input.body.trim()}`;
    const markdown = [
      mergeFrontmatter(templateFrontmatter, [
        `title: ${JSON.stringify(title)}`,
        `source-entry-id: ${input.sourceEntryId}`,
        `journal-day: ${input.journalDay}`,
      ]),
      "",
      body.trim(),
      "",
      body.includes(`^${blockId}`) ? "" : `^${blockId}`,
      "",
    ]
      .filter((line, index, lines) => line !== "" || lines[index - 1] !== "")
      .join("\n");

    await this.vault.create(path, markdown);
    const target = path.replace(/\.md$/i, "");
    return {
      path,
      blockId,
      link: `[[${target}#^${blockId}|${title}]]`,
    };
  }

  findTemplate(folder: string): TFile | null {
    const normalized = normalizePath(folder);
    for (const name of ["Template.md", "template.md", "_Template.md", "_template.md"]) {
      const file = this.vault.getFileByPath(normalizePath(`${normalized}/${name}`));
      if (file) return file;
    }
    return (
      listMarkdownFilesInFolder(this.vault, normalized, false)
        .find(
          (file) =>
            ["template.md", "_template.md"].includes(file.name.toLowerCase()) &&
            file.path.slice(normalized.length + 1).indexOf("/") < 0,
        ) ?? null
    );
  }

  private async findAvailablePath(folder: string, baseName: string): Promise<string> {
    for (let attempt = 1; attempt < 1000; attempt += 1) {
      const suffix = attempt === 1 ? "" : `-${attempt}`;
      const path = normalizePath(`${folder}/${baseName}${suffix}.md`);
      if (!this.vault.getFileByPath(path)) return path;
    }
    throw new Error("Unable to create a unique longform path.");
  }

  private async ensureFolder(path: string): Promise<void> {
    const parts = path.split("/").filter(Boolean);
    let current = "";
    for (const part of parts) {
      current = current ? `${current}/${part}` : part;
      if (this.vault.getAbstractFileByPath(current)) continue;
      await this.vault.createFolder(current);
    }
  }
}

function sanitizeFileName(title: string): string {
  const sanitized = title
    .replace(/[\\/:*?"<>|#[\]^]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[.\s-]+|[.\s-]+$/g, "")
    .slice(0, 96);
  return sanitized || t("vault.unnamed");
}

function splitFrontmatter(
  markdown: string,
): { frontmatter: string | null; body: string } {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/u.exec(normalized);
  if (!match) return { frontmatter: null, body: normalized };
  return {
    frontmatter: match[1] ?? "",
    body: normalized.slice(match[0].length),
  };
}

function mergeFrontmatter(
  templateFrontmatter: string | null,
  managedProperties: readonly string[],
): string {
  const preserved = (templateFrontmatter ?? "")
    .split("\n")
    .filter(
      (line) =>
        !/^(?:title|source-entry-id|journal-day)\s*:/u.test(line),
    );
  while (preserved.length && preserved[preserved.length - 1] === "") {
    preserved.pop();
  }
  return [
    "---",
    ...preserved,
    ...managedProperties,
    "---",
  ].join("\n");
}

function renderTemplate(
  template: string,
  title: string,
  body: string,
  input: LongformInput,
): string {
  const hasBodyToken = /\{\{\s*body\s*\}\}/u.test(template);
  const withNativeDates = renderDailyTemplate(
    template,
    input.journalDay,
    title,
  );
  const rendered = withNativeDates.replace(
    /\{\{\s*(body|journal-day|source-entry-id)\s*\}\}/gu,
    (_match, token: string) => {
      if (token === "body") return body;
      if (token === "journal-day") return input.journalDay;
      return input.sourceEntryId;
    },
  );
  return hasBodyToken ? rendered : `${rendered.trimEnd()}\n\n${body}`;
}
