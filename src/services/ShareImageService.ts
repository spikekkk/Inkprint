import { normalizePath, type Vault } from "obsidian";
import qrcode from "qrcode-generator";
import { isImageAttachment } from "../domain/attachments";
import { stripEntryTags } from "../domain/entryDisplay";
import type { DailyEntry } from "../domain/types";
import { t } from "../i18n";
import type { ShareCardStyle } from "../settings/defaults";

export interface ShareImagePalette {
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
}

export interface ShareImageResult {
  path: string;
}

export interface ShareCardOptions {
  footerText?: string;
  qrUrl?: string;
  style?: ShareCardStyle;
  showMascot?: boolean;
}

interface TagPill {
  text: string;
  x: number;
  y: number;
  width: number;
}

interface ShareCardLayout {
  height: number;
  bodyLines: string[];
  bodyHeight: number;
  tagTop: number;
  tags: TagPill[];
  tagsHeight: number;
  footerTop: number;
  manifestoY: number;
  manifestoHeight: number;
  manifestoLines: string[];
  qr: QrDrawing | null;
  style: ShareCardStyle;
  showMascot: boolean;
  cardBottom: number;
}

interface QrDrawing {
  matrix: boolean[][];
  moduleSize: number;
  size: number;
}

const WIDTH = 720;
const CARD_X = 34;
const CARD_Y = 34;
const CARD_WIDTH = WIDTH - CARD_X * 2;
const CONTENT_X = 82;
const CONTENT_WIDTH = 530;
const BODY_TOP = 170;
const BODY_LINE_HEIGHT = 45;
const MAX_SHARE_BODY_LINES = 28;
const BODY_FONT =
  '600 29px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
const TAG_FONT =
  '600 15px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
const MANIFESTO_FONT =
  '650 20px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
const MIN_MANIFESTO_HEIGHT = 110;

const COLORS = {
  ink: "#20233D",
  navy: "#181C38",
  navyLight: "#252B57",
  paper: "#FFFDF5",
  paperWarm: "#FFF6E3",
  blue: "#3F59D8",
  blueLight: "#8295FF",
  coral: "#FF6F70",
  yellow: "#FFD45C",
  mint: "#80D9B8",
  lavender: "#F0EDFF",
  lavenderBorder: "#D8D0FF",
  paperBorder: "#E9DFC8",
  muted: "#716D80",
  divider: "#DCD4C3",
};

export async function createEntryShareImage(
  vault: Vault,
  dateKey: string,
  entry: DailyEntry,
  palette: ShareImagePalette,
  options: ShareCardOptions = {},
): Promise<ShareImageResult> {
  const text = toSharePlainText(entry.body, entry.tags);
  const canvas = createEl("canvas");
  const scale = 2;
  const context = canvas.getContext("2d");
  if (!context) throw new Error(t("error.shareUnavailable"));

  const layout = computeLayout(context, text, entry.tags, options);
  canvas.width = WIDTH * scale;
  canvas.height = layout.height * scale;
  context.scale(scale, scale);

  drawPosterBackground(context, layout.height, palette);
  drawPaperCard(context, layout.cardBottom);
  drawPaperDoodles(context, layout.style);
  drawHeader(context, dateKey, entry, layout.style, layout.showMascot);
  if (layout.style !== "clean") drawSticker(context);
  drawBody(context, layout);
  if (layout.tags.length) drawTags(context, layout);
  drawManifesto(context, layout);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => {
      if (value) resolve(value);
      else reject(new Error(t("error.shareCreate")));
    }, "image/png");
  });

  const folder = normalizePath("Attachments");
  if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
  const safeId = entry.entryId.replace(/[^A-Za-z0-9-]/g, "-");
  const path = normalizePath(`${folder}/Inkprint-${dateKey}-${safeId}.png`);
  const existing = vault.getFileByPath(path);
  const targetPath = existing
    ? normalizePath(`${folder}/Inkprint-${dateKey}-${safeId}-${Date.now()}.png`)
    : path;
  await vault.createBinary(targetPath, await blob.arrayBuffer());
  return { path: targetPath };
}

export function toSharePlainText(body: string, tags: readonly string[]): string {
  return stripEntryTags(body, tags)
    .replace(/^\s*-\s+\[[ xX]\]\s*/gm, "• ")
    .replace(/!\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g, (_match, name: string) =>
      isImageAttachment(name)
        ? `[${t("share.image", { name })}]`
        : `[${t("share.attachment", { name })}]`,
    )
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(
      /!\[([^\]]*)\]\(([^)]+)\)/g,
      (_match, alt: string, path: string) =>
        isImageAttachment(path)
          ? `[${t("share.image", { name: alt || path })}]`
          : `[${t("share.attachment", { name: alt || path })}]`,
    )
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`>]/g, "")
    .trim();
}

function computeLayout(
  context: CanvasRenderingContext2D,
  text: string,
  tags: readonly string[],
  options: ShareCardOptions,
): ShareCardLayout {
  const style = options.style ?? "playful";
  const showMascot = style !== "clean" && options.showMascot !== false;
  context.font = BODY_FONT;
  const bodyLines = limitShareCardLines(
    wrapCanvasText(context, text, CONTENT_WIDTH),
  );
  const bodyHeight = Math.max(174, bodyLines.length * BODY_LINE_HEIGHT);
  const tagTop = BODY_TOP + bodyHeight + 12;
  const tagLayout = layoutTags(context, tags, CONTENT_WIDTH);
  const footerTop =
    BODY_TOP +
    bodyHeight +
    (tagLayout.tags.length ? tagLayout.height + 26 : 24);
  const manifestoY = footerTop + 18;
  const qr = options.qrUrl?.trim() ? createQrDrawing(options.qrUrl.trim()) : null;
  context.font = MANIFESTO_FONT;
  const manifestoLines = wrapCanvasText(
    context,
    options.footerText?.trim() || t("share.manifesto"),
    !showMascot ? (qr ? 390 : 556) : qr ? 330 : 450,
  ).slice(0, 6);
  const noteTop = 22 + manifestoLines.length * 25 + 10;
  const manifestoHeight = Math.max(
    MIN_MANIFESTO_HEIGHT,
    noteTop + 27,
    qr ? qr.size + 36 : 0,
  );
  const cardBottom = manifestoY + manifestoHeight + 42;
  const height = cardBottom + CARD_Y;

  return {
    height,
    bodyLines,
    bodyHeight,
    tagTop,
    tags: tagLayout.tags,
    tagsHeight: tagLayout.height,
    footerTop,
    manifestoY,
    manifestoHeight,
    manifestoLines,
    qr,
    style,
    showMascot,
    cardBottom,
  };
}

export function createQrMatrix(value: string): boolean[][] {
  const qr = qrcode(0, "L");
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  return Array.from({ length: count }, (_, row) =>
    Array.from({ length: count }, (_, column) => qr.isDark(row, column)),
  );
}

function createQrDrawing(value: string): QrDrawing | null {
  try {
    const matrix = createQrMatrix(value);
    const count = matrix.length;
    const moduleSize = Math.max(1, Math.floor(82 / count));
    return {
      matrix,
      moduleSize,
      size: count * moduleSize,
    };
  } catch {
    return null;
  }
}

function drawPosterBackground(
  context: CanvasRenderingContext2D,
  height: number,
  palette: ShareImagePalette,
): void {
  const gradient = context.createLinearGradient(0, 0, WIDTH, height);
  gradient.addColorStop(0, COLORS.navyLight);
  gradient.addColorStop(1, COLORS.navy);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, height);

  context.save();
  context.fillStyle = "#FFFFFF";
  context.globalAlpha = 0.055;
  for (let y = 16; y < height; y += 28) {
    const offset = Math.floor(y / 28) % 2 === 0 ? 0 : 14;
    for (let x = 10 + offset; x < WIDTH; x += 28) {
      context.beginPath();
      context.arc(x, y, 1.15, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();

  context.save();
  context.globalAlpha = 0.13;
  context.fillStyle = palette.accent;
  context.beginPath();
  context.arc(WIDTH - 28, -12, 230, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawPaperCard(
  context: CanvasRenderingContext2D,
  cardBottom: number,
): void {
  const height = cardBottom - CARD_Y;
  context.save();
  context.shadowColor = "rgba(4, 8, 30, 0.38)";
  context.shadowBlur = 32;
  context.shadowOffsetY = 16;
  drawRoundedRect(context, CARD_X, CARD_Y, CARD_WIDTH, height, 36);
  context.fillStyle = COLORS.paper;
  context.fill();
  context.restore();

  const paper = context.createLinearGradient(
    CARD_X,
    CARD_Y,
    CARD_X + CARD_WIDTH,
    cardBottom,
  );
  paper.addColorStop(0, COLORS.paper);
  paper.addColorStop(1, COLORS.paperWarm);
  drawRoundedRect(context, CARD_X, CARD_Y, CARD_WIDTH, height, 36);
  context.fillStyle = paper;
  context.fill();
  context.strokeStyle = COLORS.paperBorder;
  context.lineWidth = 1.5;
  context.stroke();

  context.save();
  context.globalAlpha = 0.035;
  context.fillStyle = COLORS.ink;
  for (let y = CARD_Y + 18; y < cardBottom - 12; y += 12) {
    context.fillRect(CARD_X + 14, y, CARD_WIDTH - 28, 1);
  }
  context.restore();
}

function drawPaperDoodles(
  context: CanvasRenderingContext2D,
  style: ShareCardStyle,
): void {
  if (style === "clean") return;
  context.save();
  context.strokeStyle = COLORS.blue;
  context.lineWidth = style === "playful" ? 2.8 : 2;
  context.lineCap = "round";
  context.globalAlpha = style === "playful" ? 0.58 : 0.3;
  context.setLineDash(style === "playful" ? [2, 8] : [1, 10]);
  context.beginPath();
  context.moveTo(652, 196);
  context.bezierCurveTo(674, 232, 632, 256, 652, 288);
  context.bezierCurveTo(672, 320, 632, 340, 651, 374);
  context.stroke();
  context.restore();

  if (style === "playful") {
    drawSparkle(context, 649, 184, 7, COLORS.yellow, 0.95);
    drawSparkle(context, 658, 392, 6, COLORS.coral, 0.9);
    drawSparkle(context, 632, 286, 4, COLORS.blueLight, 0.9);
  }
}

function drawHeader(
  context: CanvasRenderingContext2D,
  dateKey: string,
  entry: DailyEntry,
  style: ShareCardStyle,
  showMascot: boolean,
): void {
  if (showMascot) {
    drawMascot(
      context,
      83,
      85,
      style === "playful" ? 0.38 : 0.34,
      style === "playful",
    );
  }
  const brandX = showMascot ? 118 : CONTENT_X;
  context.fillStyle = COLORS.ink;
  context.font =
    '750 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  context.textBaseline = "alphabetic";
  context.fillText("Inkprint", brandX, 86);
  context.fillStyle = COLORS.muted;
  context.font =
    '650 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  context.fillText(t("share.eyebrow"), brandX + 1, 101);

  const time = entry.createdAt.match(/T(\d{2}:\d{2})/)?.[1] ?? "";
  const editedTime = entry.editedAt?.match(/T(\d{2}:\d{2})/)?.[1] ?? "";
  const label = `${dateKey}${time ? ` · ${time}` : ""}${
    editedTime ? ` · ${t("share.editedAt", { time: editedTime })}` : ""
  }`;
  context.font =
    '600 14px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  const pillWidth = Math.max(132, context.measureText(label).width + 44);
  drawRoundedRect(context, CONTENT_X, 120, pillWidth, 30, 15);
  context.fillStyle = "#EEF1FF";
  context.fill();
  context.strokeStyle = "#D5DCFF";
  context.lineWidth = 1;
  context.stroke();
  context.beginPath();
  context.arc(CONTENT_X + 14, 135, 4, 0, Math.PI * 2);
  context.fillStyle = COLORS.blue;
  context.fill();
  context.fillStyle = COLORS.ink;
  context.textBaseline = "middle";
  context.fillText(label, CONTENT_X + 27, 136);
  context.textBaseline = "alphabetic";
}

function drawSticker(context: CanvasRenderingContext2D): void {
  context.save();
  context.translate(604, 73);
  context.rotate(-0.1);
  context.shadowColor = "rgba(10, 12, 36, 0.22)";
  context.shadowBlur = 10;
  context.shadowOffsetY = 4;
  drawRoundedRect(context, -52, -23, 104, 46, 17);
  context.fillStyle = COLORS.coral;
  context.fill();
  context.shadowColor = "transparent";
  context.strokeStyle = "#FFF5EC";
  context.lineWidth = 2.5;
  context.stroke();
  context.fillStyle = "#FFFFFF";
  context.font =
    '750 16px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(t("share.badge"), 0, 1);
  context.restore();
}

function drawBody(
  context: CanvasRenderingContext2D,
  layout: ShareCardLayout,
): void {
  context.fillStyle = COLORS.blue;
  context.globalAlpha = 0.18;
  context.font = '700 88px Georgia, "Times New Roman", serif';
  context.fillText("“", 68, BODY_TOP + 48);
  context.globalAlpha = 1;

  context.fillStyle = COLORS.ink;
  context.font = BODY_FONT;
  context.textAlign = "left";
  context.textBaseline = "top";
  layout.bodyLines.forEach((line, index) => {
    context.fillText(line, CONTENT_X, BODY_TOP + index * BODY_LINE_HEIGHT);
  });
  context.textBaseline = "alphabetic";
}

function layoutTags(
  context: CanvasRenderingContext2D,
  tags: readonly string[],
  maxWidth: number,
): { tags: TagPill[]; height: number } {
  if (!tags.length) return { tags: [], height: 0 };
  context.font = TAG_FONT;
  const pills: TagPill[] = [];
  let x = 0;
  let y = 0;
  const height = 32;
  const gap = 8;
  for (const tag of tags) {
    const text = `#${tag}`;
    const width = Math.max(52, context.measureText(text).width + 24);
    if (x > 0 && x + width > maxWidth) {
      x = 0;
      y += height + 8;
    }
    pills.push({ text, x, y, width });
    x += width + gap;
  }
  return { tags: pills, height: y + height };
}

function drawTags(
  context: CanvasRenderingContext2D,
  layout: ShareCardLayout,
): void {
  const fills = ["#FFE3E2", "#FFF0BE", "#DDF7EE", "#E5EAFF"];
  const strokes = ["#F4B7B8", "#E8CF78", "#A9DDCC", "#BCC8FF"];
  context.font = TAG_FONT;
  context.textBaseline = "middle";
  layout.tags.forEach((tag, index) => {
    const x = CONTENT_X + tag.x;
    const y = layout.tagTop + tag.y;
    drawRoundedRect(context, x, y, tag.width, 32, 16);
    context.fillStyle = fills[index % fills.length];
    context.fill();
    context.strokeStyle = strokes[index % strokes.length];
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = COLORS.ink;
    context.textAlign = "center";
    context.fillText(tag.text, x + tag.width / 2, y + 17);
  });
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
}

function drawManifesto(
  context: CanvasRenderingContext2D,
  layout: ShareCardLayout,
): void {
  context.save();
  context.strokeStyle = COLORS.divider;
  context.lineWidth = 1.5;
  context.setLineDash([3, 7]);
  context.beginPath();
  context.moveTo(CONTENT_X, layout.footerTop);
  context.lineTo(WIDTH - CONTENT_X, layout.footerTop);
  context.stroke();
  context.restore();

  const x = 62;
  const y = layout.manifestoY;
  const width = WIDTH - x * 2;
  const height = layout.manifestoHeight;
  if (layout.style !== "clean") {
    drawFooterWash(context, x, y, width, height, layout.style);
  }
  if (layout.style === "playful") {
    drawFooterTrail(
      context,
      x,
      y,
      width,
      height,
      layout.qr,
      layout.showMascot,
    );
  }

  const mascotScale =
    layout.style === "playful"
      ? Math.max(0.72, Math.min(0.94, height / 142))
      : Math.max(0.64, Math.min(0.8, height / 160));
  const mascotY = y + height / 2 + 1;
  if (layout.showMascot) {
    if (layout.style === "playful") drawMotionLines(context, 75, mascotY);
    drawMascot(
      context,
      124,
      mascotY,
      mascotScale,
      layout.style === "playful",
    );
  }
  if (layout.style === "playful") {
    if (layout.showMascot) drawBounceMarks(context, 124, y + 17);
    drawSparkle(
      context,
      layout.showMascot ? 166 : CONTENT_X + 4,
      y + 25,
      5,
      COLORS.yellow,
      1,
    );
    drawSparkle(context, 74, y + height - 22, 4.5, COLORS.coral, 0.9);
  }

  const textX = layout.showMascot ? 190 : CONTENT_X;
  const startY = y + 22;
  context.fillStyle = COLORS.ink;
  context.font = MANIFESTO_FONT;
  context.textBaseline = "top";
  layout.manifestoLines.forEach((line, index) => {
    context.fillText(line, textX, startY + index * 25);
  });
  const noteY = startY + layout.manifestoLines.length * 25 + 11;
  context.beginPath();
  context.arc(textX + 5, noteY + 7, 3.5, 0, Math.PI * 2);
  context.fillStyle = COLORS.coral;
  context.fill();
  context.fillStyle = COLORS.muted;
  context.font =
    '600 12px -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif';
  context.fillText(t("share.humanNote"), textX + 15, noteY);
  if (layout.qr) {
    const tileSize = layout.qr.size + 12;
    drawQrCode(
      context,
      x + width - 14 - tileSize,
      y + (height - tileSize) / 2,
      layout.qr,
    );
  }
  context.textBaseline = "alphabetic";
}

function drawFooterWash(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  style: ShareCardStyle,
): void {
  context.save();
  context.globalAlpha = style === "playful" ? 0.62 : 0.34;
  const gradient = context.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, "#ECE8FF");
  gradient.addColorStop(0.62, "#F4EEFF");
  gradient.addColorStop(1, "#FFF0E4");
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(x + 34, y + 12);
  context.bezierCurveTo(x + width * 0.28, y - 4, x + width * 0.62, y + 8, x + width - 30, y + 15);
  context.bezierCurveTo(x + width + 8, y + height * 0.48, x + width - 16, y + height - 8, x + width - 44, y + height - 4);
  context.bezierCurveTo(x + width * 0.6, y + height + 8, x + width * 0.24, y + height - 2, x + 32, y + height - 8);
  context.bezierCurveTo(x - 8, y + height * 0.58, x - 4, y + 28, x + 34, y + 12);
  context.closePath();
  context.fill();
  context.restore();
}

function drawFooterTrail(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  qr: QrDrawing | null,
  showMascot: boolean,
): void {
  const tileSize = qr ? qr.size + 12 : 0;
  const targetX = qr ? x + width - 14 - tileSize - 7 : x + width - 34;
  const targetY = y + height / 2 + 4;
  context.save();
  context.strokeStyle = COLORS.blue;
  context.globalAlpha = 0.45;
  context.lineWidth = 2.2;
  context.lineCap = "round";
  context.setLineDash([1, 7]);
  context.beginPath();
  const startX = showMascot ? 164 : CONTENT_X + 4;
  context.moveTo(startX, y + height - 15);
  context.bezierCurveTo(
    x + width * 0.42,
    y + height + 3,
    x + width * 0.68,
    y + height - 10,
    targetX,
    targetY,
  );
  context.stroke();
  context.restore();
  if (!showMascot) {
    context.beginPath();
    context.arc(startX, y + height - 15, 3.2, 0, Math.PI * 2);
    context.fillStyle = COLORS.blue;
    context.fill();
  }
  drawSparkle(context, targetX + 1, targetY, 4.2, COLORS.coral, 0.9);
}

function drawBounceMarks(
  context: CanvasRenderingContext2D,
  cx: number,
  y: number,
): void {
  context.save();
  context.strokeStyle = COLORS.blue;
  context.globalAlpha = 0.52;
  context.lineWidth = 2.2;
  context.lineCap = "round";
  context.beginPath();
  context.arc(cx - 15, y + 8, 9, Math.PI * 1.1, Math.PI * 1.72);
  context.stroke();
  context.beginPath();
  context.arc(cx + 14, y + 6, 10, Math.PI * 1.3, Math.PI * 1.92);
  context.stroke();
  context.restore();
}

function drawQrCode(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  qr: QrDrawing,
): void {
  const tileSize = qr.size + 12;
  drawRoundedRect(context, x, y, tileSize, tileSize, 12);
  context.fillStyle = "#FFFDF7";
  context.fill();
  drawRoundedRect(context, x, y, tileSize, tileSize, 12);
  context.strokeStyle = "#BFC9FF";
  context.lineWidth = 1.3;
  context.stroke();

  context.fillStyle = COLORS.ink;
  const offset = 6;
  qr.matrix.forEach((row, rowIndex) => {
    row.forEach((dark, columnIndex) => {
      if (!dark) return;
      context.fillRect(
        x + offset + columnIndex * qr.moduleSize,
        y + offset + rowIndex * qr.moduleSize,
        qr.moduleSize,
        qr.moduleSize,
      );
    });
  });
}

function drawMotionLines(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
): void {
  context.save();
  context.strokeStyle = COLORS.blue;
  context.globalAlpha = 0.38;
  context.lineWidth = 2.4;
  context.lineCap = "round";
  [-18, 0, 18].forEach((offset, index) => {
    const length = [16, 22, 13][index] ?? 14;
    context.beginPath();
    context.moveTo(x, y + offset);
    context.lineTo(x + length, y + offset);
    context.stroke();
  });
  context.restore();
}

function drawMascot(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  playful = false,
): void {
  if (playful) {
    context.save();
    context.globalAlpha = 0.12;
    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.ellipse(cx, cy + 49 * scale, 32 * scale, 7 * scale, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
  context.save();
  context.translate(cx, cy);
  if (playful) {
    context.rotate(-0.065);
    context.translate(0, -2);
  }
  context.scale(scale, scale);

  if (playful) {
    context.fillStyle = COLORS.blue;
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 2.2;
    [-16, 16].forEach((footX) => {
      context.beginPath();
      context.ellipse(footX, 43, 9, 5.5, footX < 0 ? -0.2 : 0.2, 0, Math.PI * 2);
      context.fill();
      context.stroke();
    });
  }

  // Pencil sits behind the ink-drop body.
  context.save();
  context.translate(27, 18);
  context.rotate(playful ? -0.72 : -0.5);
  drawRoundedRect(context, -5.5, -42, 11, 45, 3);
  context.fillStyle = COLORS.yellow;
  context.fill();
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 2;
  context.stroke();
  drawRoundedRect(context, -5.5, -49, 11, 10, 4);
  context.fillStyle = COLORS.coral;
  context.fill();
  context.stroke();
  context.beginPath();
  context.moveTo(-5.5, 3);
  context.lineTo(5.5, 3);
  context.lineTo(0, 15);
  context.closePath();
  context.fillStyle = "#FFE7B5";
  context.fill();
  context.stroke();
  context.restore();

  if (playful) {
    context.save();
    context.strokeStyle = COLORS.blueLight;
    context.globalAlpha = 0.62;
    context.lineWidth = 2;
    context.lineCap = "round";
    context.beginPath();
    context.arc(39, -5, 17, -1.45, -0.55);
    context.stroke();
    context.beginPath();
    context.arc(44, 1, 13, -1.25, -0.48);
    context.stroke();
    context.restore();
  }

  // Ink-drop body.
  context.beginPath();
  context.moveTo(0, -47);
  context.bezierCurveTo(8, -31, 39, -15, 39, 8);
  context.bezierCurveTo(39, 29, 22, 42, 0, 42);
  context.bezierCurveTo(-22, 42, -39, 29, -39, 8);
  context.bezierCurveTo(-39, -15, -8, -31, 0, -47);
  context.closePath();
  context.fillStyle = COLORS.blue;
  context.fill();
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 2.4;
  context.stroke();

  context.save();
  context.globalAlpha = 0.55;
  context.beginPath();
  context.ellipse(-15, -18, 9, 14, -0.35, 0, Math.PI * 2);
  context.fillStyle = COLORS.blueLight;
  context.fill();
  context.restore();

  // Arms.
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-30, 19);
  context.quadraticCurveTo(-46, playful ? 2 : 13, playful ? -50 : -49, playful ? -7 : 4);
  context.stroke();
  context.beginPath();
  context.moveTo(30, 19);
  context.quadraticCurveTo(41, 18, 39, 29);
  context.stroke();

  // Face.
  context.fillStyle = "#FFFFFF";
  context.beginPath();
  context.arc(-12, -3, 7.5, 0, Math.PI * 2);
  if (!playful) context.arc(14, -3, 7.5, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = COLORS.ink;
  context.beginPath();
  context.arc(-11, -1.5, 3.2, 0, Math.PI * 2);
  if (!playful) context.arc(15, -1.5, 3.2, 0, Math.PI * 2);
  context.fill();
  if (playful) {
    context.strokeStyle = COLORS.ink;
    context.lineWidth = 2.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(10, -3);
    context.quadraticCurveTo(14, -10, 19, -3);
    context.stroke();
  }
  context.save();
  context.globalAlpha = 0.42;
  context.fillStyle = COLORS.coral;
  context.beginPath();
  context.arc(-25, 12, 6, 0, Math.PI * 2);
  context.arc(27, 12, 6, 0, Math.PI * 2);
  context.fill();
  context.restore();
  context.strokeStyle = COLORS.ink;
  context.lineWidth = 2.2;
  if (playful) {
    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.moveTo(-7, 12);
    context.quadraticCurveTo(1, 17, 9, 11);
    context.quadraticCurveTo(7, 25, 0, 25);
    context.quadraticCurveTo(-5, 23, -7, 12);
    context.closePath();
    context.fill();
    context.save();
    context.fillStyle = COLORS.coral;
    context.beginPath();
    context.ellipse(1, 21, 4, 2.5, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  } else {
    context.beginPath();
    context.moveTo(-5, 13);
    context.quadraticCurveTo(1, 19, 8, 12);
    context.stroke();
  }
  context.restore();
}

function drawSparkle(
  context: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(cx, cy - radius);
  context.quadraticCurveTo(cx + radius * 0.18, cy - radius * 0.18, cx + radius, cy);
  context.quadraticCurveTo(cx + radius * 0.18, cy + radius * 0.18, cx, cy + radius);
  context.quadraticCurveTo(cx - radius * 0.18, cy + radius * 0.18, cx - radius, cy);
  context.quadraticCurveTo(cx - radius * 0.18, cy - radius * 0.18, cx, cy - radius);
  context.fill();
  context.restore();
}

function wrapCanvasText(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (!paragraph) {
      lines.push("");
      continue;
    }
    let line = "";
    for (const character of Array.from(paragraph)) {
      const next = line + character;
      if (line && context.measureText(next).width > maxWidth) {
        lines.push(line);
        line = character.trimStart();
      } else {
        line = next;
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [t("share.blank")];
}

export function limitShareCardLines(
  lines: readonly string[],
  maxLines = MAX_SHARE_BODY_LINES,
): string[] {
  if (lines.length <= maxLines) return [...lines];
  const last = (lines[maxLines - 1] ?? "").trimEnd();
  return [...lines.slice(0, maxLines - 1), `${last}…`];
}

function drawRoundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}
