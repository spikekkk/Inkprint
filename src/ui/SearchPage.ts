import {
  SearchComponent,
  normalizePath,
  prepareSimpleSearch,
  sortSearchResults,
  type SearchResult as ObsidianSearchResult,
  type SearchResultContainer,
} from "obsidian";
import { t } from "../i18n";
import type { AppShell } from "./AppShell";

interface SearchSource {
  path: string;
  title: string;
  excerpt: string;
  searchable: string;
  blockId?: string;
  legacy?: boolean;
}

interface RankedSearchResult extends SearchSource, SearchResultContainer {
  match: ObsidianSearchResult;
}

export class SearchPage {
  constructor(private readonly shell: AppShell) {}

  async render(container: HTMLElement): Promise<void> {
    container.empty();
    const head = container.createDiv({ cls: "zss-page-heading" });
    const copy = head.createDiv();
    copy.createEl("h1", { text: t("search.title") });
    copy.createSpan({ text: t("search.desc") });

    const field = container.createDiv({ cls: "zss-search-field" });
    const search = new SearchComponent(field);
    search.setPlaceholder(t("search.placeholder"));
    search.inputEl.setAttribute("aria-label", t("search.aria"));
    const results = container.createDiv({ cls: "zss-search-results" });
    const sources = await this.collectSources();
    const draw = (value: string) => {
      const query = value.trim();
      const searchText = query ? prepareSimpleSearch(query) : null;
      const ranked: RankedSearchResult[] = [];
      sources.forEach((source) => {
        const match = searchText
          ? searchText(source.searchable)
          : { score: 0, matches: [] };
        if (match) ranked.push({ ...source, match });
      });
      if (query) sortSearchResults(ranked);
      results.empty();
      const matches = ranked.slice(0, 40);
      if (!matches.length) {
        results.createDiv({ cls: "zss-empty", text: t("empty.search") });
        return;
      }
      matches.forEach((result) => {
        const button = results.createEl("button", {
          cls: "zss-search-result",
          attr: { type: "button" },
        });
        button.createEl("small", { text: result.title });
        button.createEl("p", { text: result.excerpt });
        button.addEventListener("click", () => {
          void this.shell.options.app.workspace.openLinkText(
            result.blockId && !result.legacy
              ? `${result.path}#^${result.blockId}`
              : result.path,
            "",
            false,
          );
        });
      });
    };
    search.onChange((value) => draw(value));
    draw("");
  }

  private async collectSources(): Promise<SearchSource[]> {
    const vault = this.shell.options.vault;
    const settings = this.shell.options.settings;
    const dailyFolder = normalizePath(settings.dailyFolder);
    const longformFolder = normalizePath(settings.longformFolder);
    const results: SearchSource[] = [];
    const snapshot = await this.shell.options.services.dailyIndex.snapshot();
    for (const { day, filePath, entry } of snapshot.entries) {
      results.push({
        path: filePath,
        blockId: entry.blockId,
        legacy: entry.source === "legacy",
        title: `${day} · ${entry.createdAt.match(/T(\d{2}:\d{2})/)?.[1] ?? ""}`,
        excerpt: entry.body.slice(0, 180),
        searchable: `${day}\n${entry.body}\n${entry.tags.join(" ")}`.toLocaleLowerCase(
          "zh-CN",
        ),
      });
    }

    const longformFiles = vault
      .getFiles()
      .filter(
        (file) =>
          file.extension === "md" &&
          file.path.startsWith(`${longformFolder}/`) &&
          !file.path.startsWith(`${dailyFolder}/`),
      );
    for (const file of longformFiles) {
      const markdown = await vault.cachedRead(file);
      const frontmatter = this.shell.options.app.metadataCache.getFileCache(file)?.frontmatter;
      const title =
        typeof frontmatter?.title === "string" ? frontmatter.title : file.basename;
      const body = markdown
        .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
        .replace(/^# .+$/m, "")
        .trim();
      results.push({
        path: file.path,
        title: t("search.longform", { title }),
        excerpt: body.slice(0, 180),
        searchable: `${title}\n${body}`.toLocaleLowerCase("zh-CN"),
      });
    }
    return results;
  }
}
