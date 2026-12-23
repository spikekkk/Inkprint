import { ItemView, Platform, WorkspaceLeaf } from "obsidian";
import { VIEW_TYPE_INKPRINT } from "../constants";
import { setLanguage, t, type TranslationKey } from "../i18n";
import type { SettingsStore } from "../services/SettingsStore";
import { CheckboxService } from "../services/CheckboxService";
import { DailyIndex } from "../services/DailyIndex";
import { DailyNoteService } from "../services/DailyNoteService";
import { resolveDailyNoteSettings } from "../services/DailyNoteSettings";
import { LongformService } from "../services/LongformService";
import { RelationIndex } from "../services/RelationIndex";
import { StatsService } from "../services/StatsService";
import { FutureTaskService } from "../services/FutureTaskService";
import { VaultFolderService } from "../services/VaultFolderService";
import { AppShell } from "../ui/AppShell";
import { JournalPage } from "../ui/JournalPage";
import { SearchPage } from "../ui/SearchPage";
import { StatsPage } from "../ui/StatsPage";
import { TagPage } from "../ui/TagPage";
import { TaskPage } from "../ui/TaskPage";
import { VaultPage } from "../ui/VaultPage";
import type { AppPage } from "../ui/PageState";

export { VIEW_TYPE_INKPRINT } from "../constants";

const PAGE_TITLE_KEYS: Record<AppPage, TranslationKey> = {
  journal: "nav.journal",
  tags: "nav.tags",
  tasks: "nav.tasks",
  stats: "nav.stats",
  vault: "nav.vault",
  search: "nav.search",
};

export class InkprintView extends ItemView {
  private shell: AppShell | null = null;
  private journal: JournalPage | null = null;
  private dailyIndex: DailyIndex | null = null;
  private mobileSearchAction: HTMLElement | null = null;

  constructor(
    leaf: WorkspaceLeaf,
    private readonly settingsStore: SettingsStore,
  ) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE_INKPRINT;
  }

  getDisplayText(): string {
    return "Inkprint";
  }

  getIcon(): string {
    return "inkprint";
  }

  async onOpen(): Promise<void> {
    this.journal?.dispose();
    this.journal = null;
    this.shell?.dispose();
    this.shell = null;
    this.dailyIndex?.dispose();
    this.dailyIndex = null;
    this.contentEl.empty();
    const storedSettings = await this.settingsStore.load();
    const dailyNotes = await resolveDailyNoteSettings(
      this.app,
      this.app.vault,
    );
    if (!dailyNotes) {
      this.contentEl.createDiv({
        cls: "zss-empty",
        text: t("error.dailyNotesUnavailable"),
      });
      return;
    }
    const settings = {
      ...storedSettings,
      dailyFolder: dailyNotes.folder,
      dailyTemplate: dailyNotes.template,
    };
    setLanguage(settings.language);
    const dailyIndex = new DailyIndex(this.app.vault, {
      dailyFolder: dailyNotes.folder,
      dailyFormat: dailyNotes.format,
      recognizeLegacyEntries: settings.recognizeLegacyEntries,
    });
    this.dailyIndex = dailyIndex;
    const daily = new DailyNoteService(
      this.app.vault,
      {
        ...settings,
        dailyFolder: dailyNotes.folder,
        dailyFormat: dailyNotes.format,
        dailyTemplate: dailyNotes.template,
      },
    );
    this.shell = new AppShell({
      app: this.app,
      vault: this.app.vault,
      container: this.contentEl,
      settings,
      onPageChange: (page) => this.syncNativeHeader(page),
      services: {
        dailyIndex,
        daily,
        checkboxes: new CheckboxService(this.app.vault, {
          dailyFolder: dailyNotes.folder,
          dailyFormat: dailyNotes.format,
          dailyHeading: settings.dailyHeading,
          index: dailyIndex,
          createDailyFile: (dateKey) => daily.getOrCreateFile(dateKey),
        }),
        stats: new StatsService(this.app.vault, {
          dailyFolder: dailyNotes.folder,
          recognizeLegacyEntries: settings.recognizeLegacyEntries,
          index: dailyIndex,
        }),
        relations: new RelationIndex([], dailyIndex),
        futureTasks: new FutureTaskService(this.app.vault, {
          dailyFolder: dailyNotes.folder,
          recognizeLegacyEntries: settings.recognizeLegacyEntries,
          index: dailyIndex,
        }),
        folders: new VaultFolderService(this.app),
        longform: new LongformService(this.app.vault, {
          longformFolder: settings.longformFolder,
        }),
      },
    });
    const journal = new JournalPage(this.shell, settings);
    this.journal = journal;
    const search = new SearchPage(this.shell);
    const stats = new StatsPage(this.shell);
    const tags = new TagPage(this.shell);
    const tasks = new TaskPage(this.shell);
    const vault = new VaultPage(this.shell);
    this.shell.registerPage("journal", (container) => journal.render(container));
    this.shell.registerPage("search", (container) => search.render(container));
    this.shell.registerPage("stats", (container) => stats.render(container));
    this.shell.registerPage("tags", (container) => tags.render(container));
    this.shell.registerPage("tasks", (container) => tasks.render(container));
    this.shell.registerPage("vault", (container) => vault.render(container));
    this.shell.mount();
    if (
      Platform.isMobile &&
      (!this.mobileSearchAction || !this.mobileSearchAction.isConnected)
    ) {
      this.mobileSearchAction = this.addAction(
        "search",
        t("nav.search"),
        () => this.shell?.setPage("search"),
      );
    }
  }

  async onClose(): Promise<void> {
    this.mobileSearchAction?.remove();
    this.mobileSearchAction = null;
    this.journal?.dispose();
    this.journal = null;
    this.shell?.dispose();
    this.shell = null;
    this.dailyIndex?.dispose();
    this.dailyIndex = null;
  }

  async refresh(): Promise<void> {
    await this.onOpen();
  }

  private syncNativeHeader(page: AppPage): void {
    const title = t(PAGE_TITLE_KEYS[page]);
    const apply = (): void => {
      const leaf = this.containerEl.closest<HTMLElement>(".workspace-leaf-content");
      leaf?.querySelector<HTMLElement>(".view-header-title")?.setText(title);
    };
    apply();
    window.setTimeout(apply, 0);
  }
}
