import {
  ButtonComponent,
  DropdownComponent,
  Modal,
  Notice,
  TextComponent,
  type App,
} from "obsidian";
import { t } from "../i18n";

export class LongformModal extends Modal {
  private titleInput: TextComponent | null = null;
  private folderSelect: DropdownComponent | null = null;
  private templateHint: HTMLElement | null = null;

  constructor(
    app: App,
    private readonly body: string,
    private readonly folders: readonly string[],
    private readonly defaultFolder: string,
    private readonly templatePathFor: (folder: string) => string | null,
    private readonly onSubmit: (title: string, folder: string) => Promise<void>,
  ) {
    super(app);
  }

  onOpen(): void {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: t("longform.title") });
    this.contentEl.createEl("p", {
      text: t("longform.desc"),
    });
    this.titleInput = new TextComponent(this.contentEl)
      .setPlaceholder(t("longform.titlePlaceholder"));
    this.titleInput.inputEl.setAttribute("aria-label", t("longform.titleLabel"));
    const folderLabel = this.contentEl.createEl("label", { cls: "zss-longform-folder" });
    folderLabel.createSpan({ text: t("longform.folder") });
    this.folderSelect = new DropdownComponent(folderLabel);
    this.folders.forEach((folder) => {
      this.folderSelect?.addOption(folder, folder || t("longform.root"));
    });
    this.folderSelect
      .setValue(this.defaultFolder)
      .onChange(() => this.updateTemplateHint());
    this.folderSelect.selectEl.setAttribute("aria-label", t("longform.folderAria"));
    this.templateHint = this.contentEl.createDiv({ cls: "zss-template-hint" });
    this.updateTemplateHint();
    if (this.body) {
      this.contentEl.createEl("p", {
        cls: "zss-modal-preview",
        text: this.body.slice(0, 220),
      });
    }

    const actions = this.contentEl.createDiv({ cls: "zss-form-actions" });
    new ButtonComponent(actions)
      .setButtonText(t("common.cancel"))
      .onClick(() => this.close());
    const create = new ButtonComponent(actions)
      .setButtonText(t("longform.create"))
      .setCta();
    create.onClick(() => void this.submit(create));
    this.titleInput.inputEl.focus();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private async submit(button: ButtonComponent): Promise<void> {
    const title = this.titleInput?.getValue().trim() ?? "";
    if (!title) {
      new Notice(t("longform.needsTitle"));
      this.titleInput?.inputEl.focus();
      return;
    }
    button.setDisabled(true);
    try {
      await this.onSubmit(
        title,
        this.folderSelect?.getValue() ?? this.defaultFolder,
      );
      this.close();
    } catch (error) {
      new Notice(error instanceof Error ? error.message : t("longform.failed"));
      button.setDisabled(false);
    }
  }

  private updateTemplateHint(): void {
    if (!this.templateHint || !this.folderSelect) return;
    const template = this.templatePathFor(this.folderSelect.getValue());
    this.templateHint.setText(
      template
        ? t("longform.templateUses", { path: template })
        : t("longform.noTemplate"),
    );
  }
}
