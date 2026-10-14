// Browser side of work-order files (src/server/wo-files.ts): photos are
// shrunk before upload, then each file goes up on its own request.
import { fileNameAndTypeOk } from "./file-types";

export const MAX_UPLOAD_MB = 4;
// The allow-list in src/lib/file-types.ts: photos, PDFs, voice notes. No SVG.
export { ACCEPT_FILES } from "./file-types";
export const fileTypeOk = (f: File) => fileNameAndTypeOk(f.name, f.type);

// A phone photo (often 3–8 MB) becomes a ~300 KB JPEG at 1600 px, plenty
// to read a part number. Anything the browser can't draw is sent as is.
export async function shrinkImage(file: File, max = 1600): Promise<File> {
  if (!file.type.startsWith("image/") || /gif|svg/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Too big once shrunk: only photos get a second chance, so a 10 MB photo is
// fine but a 10 MB PDF isn't.
export const fitsUpload = (f: File) => f.size <= MAX_UPLOAD_MB * 1024 * 1024 || f.type.startsWith("image/");

export async function uploadWoFile(workOrderId: string, file: File): Promise<boolean> {
  const small = await shrinkImage(file);
  if (small.size > MAX_UPLOAD_MB * 1024 * 1024) return false;
  const body = new FormData();
  body.set("file", small);
  try {
    const res = await fetch(`/api/work-orders/${encodeURIComponent(workOrderId)}/files`, { method: "POST", body });
    return res.ok;
  } catch {
    return false;
  }
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
