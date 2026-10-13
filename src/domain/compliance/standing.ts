// Compliant or not, per vehicle or driver: every required document is on
// file and not expired. A document close to expiry still counts as valid;
// the office sees the days left on its own tab.
import type { DocumentType } from "@/db/schema";

export type DocLike = { type: DocumentType; days: number };

export const docOk = (d: DocLike | undefined) => !!d && d.days >= 0;

export function standing<D extends DocLike>(required: DocumentType[], docs: D[]) {
  const slots = required.map((type) => ({ type, doc: docs.find((d) => d.type === type) }));
  const bad = slots.filter((s) => !docOk(s.doc)).length;
  // Most urgent first: missing, then the longest expired.
  const urgency = Math.min(...slots.map((s) => (s.doc ? s.doc.days : -Infinity)), Infinity);
  return { slots, bad, total: slots.length, ok: bad === 0, urgency };
}
