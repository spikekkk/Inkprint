import { StateField, type EditorState, type Extension } from "@codemirror/state";
import {
  Decoration,
  EditorView,
  type DecorationSet,
} from "@codemirror/view";

const INLINE_ENTRY_ID = /\s+\^entry-\d{8}-\d{6}-[a-z0-9]+/giu;
const JOURNAL_META = /%% journal-meta: .*? %%/gu;
const TIMELINE_LINE = /^-[ \t]+\d{2}:\d{2}(?:\s|$)/u;

export interface HiddenSyntaxRange {
  from: number;
  to: number;
}

export function findHiddenEntrySyntax(doc: string): HiddenSyntaxRange[] {
  const ranges: HiddenSyntaxRange[] = [];
  let fence: string | null = null;
  let offset = 0;

  for (const rawLine of doc.split("\n")) {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      fence = fence === null ? marker : fence === marker ? null : fence;
      offset += rawLine.length + 1;
      continue;
    }
    if (fence !== null) {
      offset += rawLine.length + 1;
      continue;
    }

    const visible = maskInlineCode(line);
    for (const match of visible.matchAll(JOURNAL_META)) {
      const start = includeLeadingWhitespace(line, match.index ?? 0);
      ranges.push({
        from: offset + start,
        to: offset + (match.index ?? 0) + match[0].length,
      });
    }

    if (TIMELINE_LINE.test(visible)) {
      for (const match of visible.matchAll(INLINE_ENTRY_ID)) {
        ranges.push({
          from: offset + (match.index ?? 0),
          to: offset + (match.index ?? 0) + match[0].length,
        });
      }
    } else {
      const standalone = /^[ \t]*\^entry-\d{8}-\d{6}-[a-z0-9]+[ \t]*$/iu.exec(
        visible,
      );
      if (standalone) {
        const start = standalone[0].indexOf("^");
        const end = standalone[0].lastIndexOf(" ");
        ranges.push({
          from: offset,
          to: offset + (end > start ? end : standalone[0].trimEnd().length),
        });
      }
    }

    offset += rawLine.length + 1;
  }

  return ranges.sort((left, right) => left.from - right.from);
}

export const inkprintEntrySyntaxExtension: Extension = StateField.define<DecorationSet>({
  create: buildDecorations,
  update: (decorations, transaction) =>
    transaction.docChanged ? buildDecorations(transaction.state) : decorations,
  provide: (field) => EditorView.decorations.from(field),
});

function buildDecorations(state: EditorState): DecorationSet {
  const ranges = findHiddenEntrySyntax(state.doc.toString()).map(({ from, to }) =>
    Decoration.replace({}).range(from, to),
  );
  return Decoration.set(ranges, true);
}

function maskInlineCode(line: string): string {
  let result = "";
  let index = 0;
  while (index < line.length) {
    if (line[index] !== "`") {
      result += line[index];
      index += 1;
      continue;
    }
    const marker = /^`+/.exec(line.slice(index))?.[0] ?? "`";
    const close = line.indexOf(marker, index + marker.length);
    if (close === -1) {
      result += " ".repeat(marker.length);
      index += marker.length;
      continue;
    }
    result += " ".repeat(close + marker.length - index);
    index = close + marker.length;
  }
  return result;
}

function includeLeadingWhitespace(line: string, index: number): number {
  let start = index;
  while (start > 0 && (line[start - 1] === " " || line[start - 1] === "\t")) {
    start -= 1;
  }
  return start;
}
