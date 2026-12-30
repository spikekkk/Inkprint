import { describe, expect, it } from "vitest";
import { findHiddenEntrySyntax } from "../src/editor/entrySyntax";

describe("entry syntax hiding", () => {
  it("hides Inkprint block ids and journal metadata without changing the document", () => {
    const doc = [
      "## 随手记录",
      "- 10:33 今天好累呀 ^entry-20261230-103318-e5ad4f64",
      '  %% journal-meta: {"createdAt":"2026-12-30T10:33:18+08:00"} %%',
      "  ^entry-20261230-103318-e5ad4f64",
      "- 10:40 任务 %% journal-meta: {\"taskId\":\"one\"} %% ^entry-20261230-104000-a1b2",
      "```md",
      "- 10:50 示例 ^entry-20261230-105000-deadbeef",
      "```",
    ].join("\n");

    const hidden = findHiddenEntrySyntax(doc).map(({ from, to }) =>
      doc.slice(from, to),
    );

    expect(hidden).toEqual([
      " ^entry-20261230-103318-e5ad4f64",
      '  %% journal-meta: {"createdAt":"2026-12-30T10:33:18+08:00"} %%',
      "  ^entry-20261230-103318-e5ad4f64",
      ' %% journal-meta: {"taskId":"one"} %%',
      " ^entry-20261230-104000-a1b2",
    ]);
  });
});
