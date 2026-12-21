import { addIcon, Plugin, WorkspaceLeaf } from "obsidian";
import { VIEW_TYPE_INKPRINT } from "./constants";
import { setLanguage, t } from "./i18n";
import { INKPRINT_ICON } from "./icons";
import { resolveDailyNoteSettings } from "./services/DailyNoteSettings";
import { DailyNoteMetadataService } from "./services/DailyNoteMetadataService";
import { SettingsStore } from "./services/SettingsStore";
import { InkprintSettingTab } from "./settings/InkprintSettingTab";
import { InkprintView } from "./view/InkprintView";

export default class InkprintPlugin extends Plugin {
  private settingsStore!: SettingsStore;
  private dailyMetadata: DailyNoteMetadataService | null = null;

  async onload(): Promise<void> {
    addIcon("inkprint", INKPRINT_ICON);
    this.settingsStore = new SettingsStore(this);
    const settings = await this.settingsStore.load();
    setLanguage(settings.language);
    await this.startDailyMetadataWatcher(settings);
    this.register(() => this.dailyMetadata?.dispose());

    this.registerView(
      VIEW_TYPE_INKPRINT,
      (leaf: WorkspaceLeaf) => new InkprintView(leaf, this.settingsStore),
    );

    this.addRibbonIcon("inkprint", t("ribbon.open"), () => {
      void this.activateView();
    });

    this.addCommand({
      id: "open-journal",
      name: t("command.openJournal"),
      callback: () => {
        void this.activateView();
      },
    });

    this.addSettingTab(
      new InkprintSettingTab(this.app, this, this.settingsStore, () => {
        void this.refreshViews();
      }),
    );
  }

  private async activateView(): Promise<void> {
    const existingLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_INKPRINT);
    let leaf = existingLeaves[0];

    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({
        type: VIEW_TYPE_INKPRINT,
        active: true,
      });
    }

    await this.app.workspace.revealLeaf(leaf);
  }

  private async refreshViews(): Promise<void> {
    const settings = await this.settingsStore.load();
    await this.startDailyMetadataWatcher(settings);
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_INKPRINT);
    for (const leaf of leaves) {
      if (leaf.view instanceof InkprintView) await leaf.view.refresh();
    }
  }

  private async startDailyMetadataWatcher(
    settings: Awaited<ReturnType<SettingsStore["load"]>>,
  ): Promise<void> {
    this.dailyMetadata?.dispose();
    const dailyNotes = await resolveDailyNoteSettings(
      this.app,
      this.app.vault,
      settings,
    );
    this.dailyMetadata = new DailyNoteMetadataService(this.app, {
      dailyFolder: dailyNotes.folder,
      dailyFormat: dailyNotes.format,
      dailyTemplate: dailyNotes.template,
    });
    this.dailyMetadata.startWatching();
  }
}
