import {
  ButtonComponent,
  Modal,
  Notice,
  TextComponent,
  type App,
} from "obsidian";
import { t } from "../i18n";

export class FolderRenameModal extends Modal {
  private input: TextComponent | null = null;

  constructor(
    app: App,
    private readonly currentName: string,
    private readonly onSubmit: (name: string) => Promise<void>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: t("vault.renameTitle") });
    this.input = new TextComponent(this.contentEl)
      .setValue(this.currentName)
      .setPlaceholder(t("vault.newFolderName"));
    this.input.inputEl.setAttribute("aria-label", t("vault.newFolderName"));
    const actions = this.contentEl.createDiv({ cls: "zss-form-actions" });
    new ButtonComponent(actions)
      .setButtonText(t("common.cancel"))
      .onClick(() => this.close());
    const save = new ButtonComponent(actions)
      .setButtonText(t("common.save"))
      .setCta()
      .onClick(() => void this.submit(save));
    this.input.inputEl.select();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private async submit(button: ButtonComponent): Promise<void> {
    const name = this.input?.getValue().trim() ?? "";
    if (!name) {
      new Notice(t("vault.renameEmpty"));
      return;
    }
    button.setDisabled(true);
    try {
      await this.onSubmit(name);
      this.close();
    } catch (error) {
      new Notice(error instanceof Error ? error.message : t("vault.renameFailed"));
      button.setDisabled(false);
    }
  }
}
