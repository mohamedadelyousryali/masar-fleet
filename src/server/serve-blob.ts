import "server-only";
import { fileTypeFor, opensInline } from "@/lib/file-types";

// No script, no forms, an opaque origin; the browser's own image view still
// renders. Sent with every stored file, as an attachment or not.
const SANDBOX_CSP = "sandbox; default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'";
// Chrome refuses to start its PDF viewer in a sandboxed document, so an inline
// PDF gets the same lockdown minus the sandbox flag. The viewer runs on its
// own origin, never the app's, so a script in the PDF can't reach the app.
const PDF_CSP = "default-src 'none'; object-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'; frame-ancestors 'self'";

// The one way a stored file (work-order file, document scan) goes back to the
// browser. The Content-Type comes from the allow-list (src/lib/file-types.ts),
// never straight from the row, so an old or forged type can't make the app
// origin run a page: an unknown type goes out as a download of plain bytes.
// Images and PDFs open in the browser unless ?download; the rest download.
export function serveBlob(req: Request, f: { name: string; type: string; size: number; data: Uint8Array }) {
  const known = fileTypeFor(f.type);
  const inline = known !== null && opensInline(known.type) && !new URL(req.url).searchParams.has("download");
  return new Response(new Uint8Array(f.data), {
    headers: {
      "Content-Type": known?.type ?? "application/octet-stream",
      "Content-Length": String(f.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": inline && known.kind === "pdf" ? PDF_CSP : SANDBOX_CSP,
      "Cross-Origin-Resource-Policy": "same-origin",
    },
  });
}
