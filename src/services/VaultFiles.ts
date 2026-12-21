import { normalizePath, TFile, TFolder, type Vault } from "obsidian";

export function getVaultFolder(vault: Vault, path: string): TFolder | null {
  const normalized = normalizePath(path);
  if (!normalized) return vault.getRoot();
  const entry = vault.getAbstractFileByPath(normalized);
  return entry instanceof TFolder ? entry : null;
}

export function listMarkdownFilesInFolder(
  vault: Vault,
  path: string,
  recursive = true,
): TFile[] {
  const folder = getVaultFolder(vault, path);
  if (!folder) return [];
  const files: TFile[] = [];
  const visit = (current: TFolder): void => {
    for (const child of current.children) {
      if (child instanceof TFile) {
        if (child.extension === "md") files.push(child);
      } else if (recursive && child instanceof TFolder) {
        visit(child);
      }
    }
  };
  visit(folder);
  return files;
}

export function listVaultFolders(vault: Vault): TFolder[] {
  const root = vault.getRoot();
  const folders: TFolder[] = [];
  const visit = (folder: TFolder): void => {
    folders.push(folder);
    for (const child of folder.children) {
      if (child instanceof TFolder) visit(child);
    }
  };
  visit(root);
  return folders;
}
