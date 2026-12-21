const IMAGE_EXTENSIONS = new Set([
  "avif",
  "bmp",
  "gif",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "webp",
]);

const AUDIO_EXTENSIONS = new Set([
  "3gp",
  "flac",
  "m4a",
  "mp3",
  "ogg",
  "wav",
]);

const VIDEO_EXTENSIONS = new Set([
  "mkv",
  "mov",
  "mp4",
  "ogv",
  "webm",
]);

export function attachmentExtension(path: string): string {
  const clean = path.split(/[?#]/, 1)[0] ?? path;
  const slash = clean.lastIndexOf("/");
  const name = slash >= 0 ? clean.slice(slash + 1) : clean;
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
}

export function isImageAttachment(path: string): boolean {
  return IMAGE_EXTENSIONS.has(attachmentExtension(path));
}

export function shouldEmbedAttachment(path: string): boolean {
  const extension = attachmentExtension(path);
  return (
    IMAGE_EXTENSIONS.has(extension) ||
    AUDIO_EXTENSIONS.has(extension) ||
    VIDEO_EXTENSIONS.has(extension) ||
    extension === "pdf"
  );
}
