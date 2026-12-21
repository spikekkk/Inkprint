import { describe, expect, it } from "vitest";
import {
  createQrMatrix,
  toSharePlainText,
} from "../src/services/ShareImageService";

describe("share image text", () => {
  it("turns common markdown into readable plain text", () => {
    expect(
      toSharePlainText(
        "- [ ] 读完 [[朝花夕拾|朝花夕拾]] 并写一段感受 #书评\n**重点** [链接](https://example.com)",
        ["书评"],
      ),
    ).toBe("• 读完 朝花夕拾 并写一段感受\n重点 链接");
  });

  it("labels embedded documents and images correctly", () => {
    expect(
      toSharePlainText(
        "![[Attachments/paper.pdf]] ![[Attachments/photo.png]]",
        [],
      ),
    ).toBe(
      "[附件：Attachments/paper.pdf] [图片：Attachments/photo.png]",
    );
  });

  it("builds a local QR matrix for custom share destinations", () => {
    const matrix = createQrMatrix("https://obsidian.md/plugins?id=inkprint");
    expect(matrix.length).toBeGreaterThan(20);
    expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
    expect(matrix.flat().some(Boolean)).toBe(true);
    expect(matrix.flat().some((value) => !value)).toBe(true);
  });
});
