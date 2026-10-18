"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Siren } from "lucide-react";
import { assignIncidentAction, type AssignActionResult } from "@/server/actions";
import { Button } from "@/components/atoms/button";
import { fill } from "@/i18n/fill";
import { useAction } from "@/lib/use-action";

export type EmergencyItem = { id: string; title: string; detail: string; secondsLeft: number };

// SOS / hard impact nobody has taken yet (docs/ux/incidents.md, Flow 5): a
// red bar on every office page for the Ops Manager and the Dispatcher, at
// the same time, with the 2 minutes they have to take it.
type Labels = { take: string; open: string; takeWithin: string; overdue: string; taken: string };

export function EmergencyBanner({
  locale,
  meId,
  items,
  labels,
}: {
  locale: "ar" | "en";
  meId: string;
  items: EmergencyItem[];
  labels: Labels;
}) {
  if (!items.length) return null;
  return (
    <div role="alert" className="flex flex-col divide-y divide-(--color-text-on-danger)/20 bg-danger-solid text-on-danger">
      {items.map((e) => (
        <Row key={`${e.id}:${e.secondsLeft}`} locale={locale} meId={meId} item={e} labels={labels} />
      ))}
    </div>
  );
}

function Row({ locale, meId, item, labels }: { locale: "ar" | "en"; meId: string; item: EmergencyItem; labels: Labels }) {
  const router = useRouter();
  const { pending, run } = useAction();
  const [left, setLeft] = useState(item.secondsLeft);
  useEffect(() => {
    const end = Date.now() + item.secondsLeft * 1000;
    const id = setInterval(() => setLeft(Math.round((end - Date.now()) / 1000)), 1000);
    return () => clearInterval(id);
  }, [item.secondsLeft]);
  const mmss = `${Math.floor(Math.max(left, 0) / 60)}:${String(Math.max(left, 0) % 60).padStart(2, "0")}`;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 text-body">
      <Siren className="icon-size-lg shrink-0 animate-pulse" />
      <span className="font-semibold">{item.title}</span>
      <span className="opacity-90">{item.detail}</span>
      <span className="font-medium tabular-nums">{left > 0 ? fill(labels.takeWithin, { time: mmss }) : labels.overdue}</span>
      <span className="ms-auto flex gap-2">
        <Button
          size="sm"
          className="bg-(--color-text-on-danger) text-danger hover:bg-(--color-text-on-danger)/90"
          disabled={pending}
          onClick={() =>
            // "Assign to me", expecting nobody on it: if a colleague was faster,
            // say who (the driver already sees their name).
            run(() => assignIncidentAction(item.id, meId, null), {
              success: "done",
              failure: (r) => {
                const f = r as Extract<AssignActionResult, { ok: false }>;
                return f.code === "taken" ? fill(labels.taken, { name: locale === "ar" ? f.nameAr : f.nameEn }) : undefined;
              },
              onDone: () => router.push(`/${locale}/incidents/${item.id}`),
            })
          }
        >
          {labels.take}
        </Button>
        <Link prefetch={false} href={`/${locale}/incidents/${item.id}`} className="inline-flex h-7 items-center rounded-lg border border-(--color-text-on-danger)/60 px-2.5 text-body-strong hover:bg-(--color-text-on-danger)/10">
          {labels.open}
        </Link>
      </span>
    </div>
  );
}
