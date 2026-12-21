import {
  FuzzySuggestModal,
  type App,
  type FuzzyMatch,
} from "obsidian";
import { t } from "../i18n";

export interface RelationCandidate {
  title: string;
  meta: string;
  excerpt: string;
  link: string;
  searchable: string;
}

export class RelationPickerModal extends FuzzySuggestModal<RelationCandidate> {
  constructor(
    app: App,
    private readonly candidates: readonly RelationCandidate[],
    private readonly onSelect: (link: string) => void,
  ) {
    super(app);
    this.limit = 80;
    this.emptyStateText = t("relationPicker.empty");
    this.setPlaceholder(t("relationPicker.search"));
  }

  async onOpen(): Promise<void> {
    await super.onOpen();
    this.modalEl.addClass("inkprint-relation-picker-modal");
    this.modalEl.querySelector(".zss-relation-picker-head")?.remove();
    const head = this.modalEl.createDiv({ cls: "zss-relation-picker-head" });
    head.createEl("h2", { text: t("relationPicker.title") });
    head.createEl("p", { text: t("relationPicker.desc") });
    this.modalEl.prepend(head);
  }

  getItems(): RelationCandidate[] {
    return [...this.candidates];
  }

  getItemText(item: RelationCandidate): string {
    return item.searchable;
  }

  renderSuggestion(match: FuzzyMatch<RelationCandidate>, el: HTMLElement): void {
    const candidate = match.item;
    el.addClass("zss-relation-picker-item");
    const copy = el.createDiv();
    copy.createEl("strong", { text: candidate.title });
    copy.createEl("small", { text: candidate.meta });
    if (candidate.excerpt) {
      el.createEl("p", { text: candidate.excerpt });
    }
  }

  onChooseItem(item: RelationCandidate): void {
    this.onSelect(item.link);
  }
}
