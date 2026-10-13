// Two past renewals for every seeded document, each with its scan, so the
// document tabs show a real history: the latest one issued the current
// number and expiry, the one before it the previous term. Deterministic (no
// rand()), so nothing else in the seed shifts.
import { createHash } from "node:crypto";
import type * as s from "./schema";
import { DEFAULT_VALIDITY_YEARS } from "@/domain/compliance/block-rules";
import { samplePdf } from "@/lib/sample-pdf";

const COST: Record<s.DocumentType, number> = {
  istimara: 300,
  insurance: 3400,
  fahas: 150,
  operating_card: 200,
  license: 400,
  iqama: 650,
  driver_card: 100,
};
const BY = ["u-ops", "u-ops-2", "u-admin"];
const DAY = 86_400_000;

export function buildRenewals(docs: s.Document[], now: Date) {
  const files: (typeof s.documentFiles.$inferInsert)[] = [];
  const renewals: (typeof s.documentRenewals.$inferInsert)[] = [];
  docs.forEach((doc, i) => {
    const years = DEFAULT_VALIDITY_YEARS[doc.type];
    const back = (d: Date, k: number) => new Date(Date.UTC(d.getUTCFullYear() - k * years, d.getUTCMonth(), d.getUTCDate()));
    // Numbers of the earlier terms: same shape as today's, other digits.
    const older = (k: number) => `${doc.number.slice(0, -4)}${String((Number(doc.number.slice(-4)) + k * 3571) % 10000).padStart(4, "0")}`;
    // Renewed a few days to three weeks before the old term ran out, or
    // (for a term that runs past one validity period) a few weeks ago.
    const lead = (3 + ((i * 7) % 19)) * DAY;
    const latest = Math.min(back(doc.expiresAt, 1).getTime() - lead, now.getTime() - lead - 7 * DAY) + 9 * 3_600_000;
    for (let k = 1; k <= 2; k++) {
      const newExpiresAt = back(doc.expiresAt, k - 1);
      const previousExpiresAt = back(doc.expiresAt, k);
      const at = back(new Date(latest), k - 1);
      at.setUTCHours(9 + ((i + k) % 6), (i * 13) % 60);
      const newNumber = k === 1 ? doc.number : older(k - 1);
      const data = samplePdf(doc.type, newNumber, at, newExpiresAt);
      const fileId = `df-${doc.id}-${k}`;
      files.push({
        id: fileId,
        documentId: doc.id,
        name: `${doc.type}-${newNumber}.pdf`,
        type: "application/pdf",
        size: data.length,
        data,
        createdAt: at,
        createdByUserId: BY[(i + k) % BY.length],
        sha256: createHash("sha256").update(data).digest("hex"),
      });
      renewals.push({
        id: `dr-${doc.id}-${k}`,
        documentId: doc.id,
        previousNumber: older(k),
        newNumber,
        previousExpiresAt,
        newExpiresAt,
        costSar: COST[doc.type],
        fileId,
        byUserId: BY[(i + k) % BY.length],
        at,
      });
    }
  });
  return { files, renewals };
}
