import { describe, expect, it } from "vitest";
import { type App, TFile, TFolder } from "obsidian";
import { VaultFolderService } from "../src/services/VaultFolderService";

function folder(path: string, name: string, children: TFile[] = []): TFolder {
  return Object.assign(new TFolder(), {
    path,
    name,
    children,
    isRoot: () => path === "",
  });
}

describe("VaultFolderService", () => {
  it("excludes the vault's configured Obsidian folder", () => {
    const config = folder(".inkprint-config", ".inkprint-config");
    const daily = folder("Daily", "Daily");
    const root = Object.assign(folder("", ""), {
      children: [config, daily],
    });
    const vault = {
      configDir: ".inkprint-config",
      getRoot: () => root,
    };
    const service = new VaultFolderService({ vault } as unknown as App);

    expect(service.listFolders().map((item) => item.path)).toEqual(["", "Daily"]);
  });

  it("excludes nested folders inside the configured config folder", () => {
    const nested = folder(".inkprint-config/plugins", "plugins");
    const config = Object.assign(folder(".inkprint-config", ".inkprint-config"), {
      children: [nested],
    });
    const daily = folder("Daily", "Daily");
    const root = Object.assign(folder("", ""), {
      children: [config, daily],
    });
    const vault = {
      configDir: ".inkprint-config",
      getRoot: () => root,
    };
    const service = new VaultFolderService({ vault } as unknown as App);

    expect(service.listFolders().map((item) => item.path)).toEqual(["", "Daily"]);
  });
});
