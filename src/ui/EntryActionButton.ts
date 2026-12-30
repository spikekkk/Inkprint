import { setIcon } from "obsidian";

interface EntryActionButtonOptions {
  icon: string;
  label: string;
  onSelect: () => void | Promise<void>;
}

export function createEntryActionButton(
  parent: HTMLElement,
  options: EntryActionButtonOptions,
): HTMLButtonElement {
  const button = parent.createEl("button", {
    cls: "zss-entry-action",
    attr: {
      type: "button",
      "aria-label": options.label,
      title: options.label,
    },
  });
  const icon = button.createSpan({ cls: "zss-entry-action-icon" });
  setIcon(icon, options.icon);
  button.addEventListener("click", () => void options.onSelect());
  return button;
}
