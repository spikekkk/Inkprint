import { ButtonComponent, Modal, type App } from "obsidian";
import { t } from "../i18n";

export class ShareImageModal extends Modal {
  constructor(
    app: App,
    private readonly imagePath: string,
  ) {
    super(app);
  }

  onOpen(): void {
    this.modalEl.addClass("inkprint-share-modal");
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: t("share.title") });
    this.contentEl.createEl("p", {
      cls: "zss-share-desc",
      text: t("share.modalDesc"),
    });
    const preview = this.contentEl.createDiv({ cls: "zss-share-preview" });
    const image = preview.createEl("img", {
      attr: {
        src: this.app.vault.adapter.getResourcePath(this.imagePath),
        alt: t("share.alt"),
      },
    });
    image.draggable = true;
    this.contentEl.createEl("p", {
      cls: "zss-share-path",
      text: this.imagePath,
    });
    const actions = this.contentEl.createDiv({ cls: "zss-form-actions" });
    new ButtonComponent(actions)
      .setButtonText(t("share.open"))
      .onClick(() => {
        void this.app.workspace.openLinkText(this.imagePath, "", true);
        this.close();
      });
    new ButtonComponent(actions)
      .setButtonText(t("common.close"))
      .onClick(() => this.close());
  }
}
