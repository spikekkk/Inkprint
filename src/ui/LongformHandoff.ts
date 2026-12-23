import type { App } from "obsidian";

export async function openLongformInNativeEditor(
  app: App,
  path: string,
): Promise<void> {
  const file = app.vault.getFileByPath(path);
  if (!file) throw new Error(`Could not find the longform note: ${path}`);
  const leaf = app.workspace.getLeaf("tab");
  await leaf.openFile(file);
}
