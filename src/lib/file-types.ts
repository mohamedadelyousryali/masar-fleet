// The file types Masar stores and serves back (work-order files, document
// scans): one allow-list, read by the upload checks in the browser, by the
// upload routes and by serveBlob(). Anything a browser could run as a page
// (SVG, HTML, XML...) is left out on purpose. Pure: safe to import anywhere.

type Kind = "image" | "pdf" | "audio";
type FileType = { kind: Kind; ext: readonly string[]; magic: (b: Uint8Array) => boolean };

const at = (b: Uint8Array, offset: number, ...bytes: number[]) => bytes.every((x, i) => b[offset + i] === x);
const ascii = (b: Uint8Array, offset: number, text: string) => at(b, offset, ...Array.from(text, (c) => c.charCodeAt(0)));
// MP4 family (m4a, iPhone voice memos): a "ftyp" box right after the size.
const isMp4 = (b: Uint8Array) => ascii(b, 4, "ftyp");
// MPEG audio frame sync (mp3 without tags, AAC in ADTS).
const isMpegFrame = (b: Uint8Array) => b[0] === 0xff && (b[1] & 0xe0) === 0xe0;

export const FILE_TYPES: Record<string, FileType> = {
  "image/jpeg": { kind: "image", ext: ["jpg", "jpeg"], magic: (b) => at(b, 0, 0xff, 0xd8, 0xff) },
  "image/png": { kind: "image", ext: ["png"], magic: (b) => at(b, 0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) },
  "image/webp": { kind: "image", ext: ["webp"], magic: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP") },
  "image/gif": { kind: "image", ext: ["gif"], magic: (b) => ascii(b, 0, "GIF87a") || ascii(b, 0, "GIF89a") },
  "application/pdf": { kind: "pdf", ext: ["pdf"], magic: (b) => ascii(b, 0, "%PDF-") },
  // Voice notes on a work order.
  "audio/mpeg": { kind: "audio", ext: ["mp3"], magic: (b) => ascii(b, 0, "ID3") || isMpegFrame(b) },
  "audio/mp4": { kind: "audio", ext: ["m4a", "mp4"], magic: isMp4 },
  "audio/x-m4a": { kind: "audio", ext: ["m4a"], magic: isMp4 },
  "audio/aac": { kind: "audio", ext: ["aac"], magic: isMpegFrame },
  "audio/ogg": { kind: "audio", ext: ["ogg", "oga", "opus"], magic: (b) => ascii(b, 0, "OggS") },
  "audio/webm": { kind: "audio", ext: ["webm", "weba"], magic: (b) => at(b, 0, 0x1a, 0x45, 0xdf, 0xa3) },
  "audio/wav": { kind: "audio", ext: ["wav"], magic: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WAVE") },
  "audio/x-wav": { kind: "audio", ext: ["wav"], magic: (b) => ascii(b, 0, "RIFF") && ascii(b, 8, "WAVE") },
};

// For <input accept>: the exact types and extensions, never image/* (which
// would offer SVG).
export const ACCEPT_FILES = Array.from(
  new Set([...Object.keys(FILE_TYPES), ...Object.values(FILE_TYPES).flatMap((t) => t.ext.map((e) => `.${e}`))]),
).join(",");

// "audio/webm;codecs=opus" → "audio/webm".
export const baseType = (type: string) => type.split(";")[0].trim().toLowerCase();
const extOf = (name: string) => /\.([^./\\]+)$/.exec(name)?.[1]?.toLowerCase() ?? "";

export function fileTypeFor(type: string) {
  const t = baseType(type);
  return Object.hasOwn(FILE_TYPES, t) ? { type: t, ...FILE_TYPES[t] } : null;
}

// Declared type and file name agree with each other and with the list. The
// browser checks this before uploading; the server checks it again, plus the
// first bytes (fileBytesOk), whatever the browser sent.
export function fileNameAndTypeOk(name: string, type: string) {
  const ft = fileTypeFor(type);
  return !!ft && ft.ext.includes(extOf(name));
}

export function fileBytesOk(type: string, data: Uint8Array) {
  const ft = fileTypeFor(type);
  return !!ft && ft.magic(data);
}

// Opened in the browser (images, PDFs); anything else is downloaded.
export const opensInline = (type: string) => {
  const kind = fileTypeFor(type)?.kind;
  return kind === "image" || kind === "pdf";
};
