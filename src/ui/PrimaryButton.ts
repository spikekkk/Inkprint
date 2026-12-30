import { setIcon } from "obsidian";

export function setPrimaryButtonContent(
  button: HTMLButtonElement,
  label: string,
  icon = "plus",
): void {
  button.empty();
  const iconHost = button.createSpan({ cls: "zss-primary-button-icon" });
  setIcon(iconHost, icon);
  button.createSpan({ cls: "zss-primary-button-label", text: label });
}
