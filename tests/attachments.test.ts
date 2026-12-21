import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  attachmentExtension,
  isImageAttachment,
  shouldEmbedAttachment,
} from "../src/domain/attachments";

describe("attachment formats", () => {
  it("separates image previews from other Obsidian embeds", () => {
    expect(isImageAttachment("Attachments/photo.JPG")).toBe(true);
    expect(isImageAttachment("Attachments/paper.pdf")).toBe(false);
    expect(isImageAttachment("Attachments/voice.mp3")).toBe(false);
    expect(shouldEmbedAttachment("Attachments/paper.pdf")).toBe(true);
    expect(shouldEmbedAttachment("Attachments/voice.mp3")).toBe(true);
    expect(shouldEmbedAttachment("Attachments/archive.zip")).toBe(false);
  });

  it("reads extensions from vault paths and URLs", () => {
    expect(attachmentExtension("Attachments/photo.png?raw=1")).toBe("png");
    expect(attachmentExtension("README")).toBe("");
  });

  it("lets Obsidian choose attachment paths and generate links", () => {
    const journal = readFileSync(
      resolve(process.cwd(), "src/ui/JournalPage.ts"),
      "utf8",
    );
    const composer = readFileSync(
      resolve(process.cwd(), "src/ui/Composer.ts"),
      "utf8",
    );
    expect(journal).toContain("getAvailablePathForAttachment");
    expect(journal).toContain("generateMarkdownLink");
    expect(journal).toContain("shouldEmbedAttachment(attachment.path)");
    expect(composer).toContain("fileInput.multiple = true");
    expect(composer).not.toContain('fileInput.accept = "image/*"');
  });
});
