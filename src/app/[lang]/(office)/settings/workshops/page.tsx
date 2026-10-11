import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoAccess } from "@/components/fleet/no-access";
import { WorkshopSheet } from "@/components/settings/workshops";
import { db } from "@/db/client";
import * as s from "@/db/schema";
import { branchName, listBranches } from "@/db/queries/branches";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { pageAccess } from "@/lib/auth/guard";

// Settings → Workshops (docs/ux/maintenance-cycle.md, Setup): the company's
// own list. Phone and location go to the driver with the WO task; makes and
// "dealer" drive the suggestion in the booking picker.
export default async function WorkshopsPage() {
  const locale = await getLocale();
  const gate = await pageAccess("workspace", locale);
  if (!gate) return <NoAccess />;
  const [t, branches, workshops] = await Promise.all([getDictionary(), listBranches(), db.select().from(s.workshops)]);
  const tw = t.settings.workshops;
  const ar = locale === "ar";
  const branchOf = (id: string) => {
    const b = branches.find((x) => x.id === id);
    return b ? branchName(b, locale) : "—";
  };
  const branchOptions = branches.map((b) => ({ value: b.id, label: branchName(b, locale) }));
  const rows = workshops
    .map((w) => ({ ...w, name: ar ? w.nameAr : w.nameEn, branch: branchOf(w.branchId) }))
    .sort((a, b) => a.branch.localeCompare(b.branch, locale) || a.name.localeCompare(b.name, locale));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.nav.workshops}</CardTitle>
        <CardDescription>{tw.desc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="workshops-table">
            <thead className="bg-muted text-muted-foreground">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                <th>{tw.name}</th>
                <th>{tw.branch}</th>
                <th>{tw.type}</th>
                <th>{tw.brands}</th>
                <th>{tw.phone}</th>
                <th>{tw.location}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-muted-foreground">
                    {tw.empty}
                  </td>
                </tr>
              )}
              {rows.map((w) => (
                <tr key={w.id} className="[&>td]:px-4 [&>td]:py-3">
                  <td className="font-medium">{w.name}</td>
                  <td>{w.branch}</td>
                  <td>
                    {w.internal ? tw.internal : tw.external}
                    {w.dealer && <span className="ms-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{tw.dealer}</span>}
                  </td>
                  <td>{w.brands?.length ? w.brands.join(ar ? "، " : ", ") : "—"}</td>
                  <td dir="ltr" className="text-start tabular-nums">
                    {w.phone ?? "—"}
                  </td>
                  <td>
                    {w.lat !== null && w.lng !== null ? (
                      <a
                        href={`https://maps.google.com/?q=${w.lat},${w.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        {w.address ?? `${w.lat}, ${w.lng}`}
                      </a>
                    ) : (
                      (w.address ?? "—")
                    )}
                  </td>
                  <td className="text-end">
                    <WorkshopSheet workshop={w} branches={branchOptions} t={t.settings} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-1">
          <WorkshopSheet workshop={null} branches={branchOptions} t={t.settings} />
        </div>
      </CardContent>
    </Card>
  );
}
