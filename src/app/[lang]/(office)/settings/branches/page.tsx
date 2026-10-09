import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NoAccess } from "@/components/fleet/no-access";
import { AddBranchForm, DeleteBranchButton } from "@/components/settings/branches";
import { branchName, branchUsage, listBranches } from "@/db/queries/branches";
import { isCity } from "@/domain/settings/cities";
import { getDictionary, getLocale } from "@/i18n/dictionary";
import { formatNumber } from "@/lib/format";
import { pageAccess } from "@/lib/auth/guard";

export default async function BranchesPage() {
  const locale = await getLocale();
  const gate = await pageAccess("workspace", locale);
  if (!gate) return <NoAccess />;
  const [t, branches, usage] = await Promise.all([getDictionary(), listBranches(), branchUsage()]);
  const tb = t.settings.branches;
  const n = (x: number) => formatNumber(x, locale);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.settings.nav.branches}</CardTitle>
        <CardDescription>{tb.desc}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr className="[&>th]:px-4 [&>th]:py-3 [&>th]:text-start [&>th]:text-[13px] [&>th]:font-medium">
                <th>{tb.name}</th>
                <th>{tb.city}</th>
                <th className="text-end!">{tb.vehicles}</th>
                <th className="text-end!">{tb.drivers}</th>
                <th className="text-end!">{tb.users}</th>
                <th className="text-end!">{tb.workshops}</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {branches.map((b) => {
                const u = usage(b.id);
                const inUse = u.vehicles + u.drivers + u.users + u.invites > 0;
                return (
                  <tr key={b.id} className="[&>td]:px-4 [&>td]:py-3">
                    <td className="font-medium">{branchName(b, locale)}</td>
                    <td>{isCity(b.city) ? t.settings.cities[b.city] : b.city}</td>
                    <td className="text-end tabular-nums">{n(u.vehicles)}</td>
                    <td className="text-end tabular-nums">{n(u.drivers)}</td>
                    <td className="text-end tabular-nums">{n(u.users)}</td>
                    <td className="text-end tabular-nums">{n(u.workshops)}</td>
                    <td className="text-end">
                      {inUse ? (
                        <span className="text-xs text-muted-foreground" title={tb.inUse}>
                          —
                        </span>
                      ) : (
                        <DeleteBranchButton branchId={b.id} name={branchName(b, locale)} t={t.settings} />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-4 pb-1">
          <AddBranchForm locale={locale} t={t.settings} />
        </div>
      </CardContent>
    </Card>
  );
}
