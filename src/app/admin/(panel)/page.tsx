import Link from "next/link";
import { requireUser, can } from "@/server/auth";
import { getDashboard, getAdminLocale } from "@/server/admin";
import { applicationCounts } from "@/server/applications";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { LOCALE_META } from "@/i18n/config";
import { formatDate } from "@/lib/datetime";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { Ltr } from "@/components/LocalDate";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const [data, counts, settings, locale] = await Promise.all([getDashboard(), applicationCounts(), getSettings(), getAdminLocale()]);
  const a = getDict(locale).admin;
  const total = Object.values(counts).reduce((x, y) => x + y, 0);
  const stat = (label: string, value: number, tone = "text-brand") => (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-3xl font-bold ${tone}`}><bdi>{value}</bdi></p>
    </div>
  );
  return (
    <>
      <PageTitle title={a.dashboard} sub={`${user.name} · ${user.roleName}`} />
      {sp.denied && <p className="mb-4 rounded-lg bg-warn/15 px-4 py-2 text-sm text-warn">You do not have permission to open that page.</p>}
      {can(user, "applications.view") && (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stat(a.totalApplications, total)}
          {stat(a.newApplications, counts.new ?? 0)}
          {stat(a.underReview, counts.under_review ?? 0, "text-warn")}
          {stat(a.approved, counts.approved ?? 0, "text-ok")}
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-3">
        {can(user, "applications.view") && (
          <Card title={a.recentSubmissions} className="lg:col-span-2" action={<Link href="/admin/applications" className="text-sm font-semibold text-brand">{a.all} →</Link>}>
            {data.recentApps.length === 0 ? (
              <p className="text-sm text-muted">{a.noData}</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.recentApps.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <Link href={`/admin/applications/${r.id}`} className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{r.studentName}</span>
                      <span className="block truncate text-xs text-muted">{r.guardianName} · <Ltr>{r.reference}</Ltr></span>
                    </Link>
                    <span className="hidden text-xs text-muted sm:block"><bdi>{formatDate(r.createdAt, locale, settings.datetime, { time: true, calendar: "gregorian", style: "medium" })}</bdi></span>
                    <Badge tone={r.status}>{a.appStatus[r.status as keyof typeof a.appStatus] ?? r.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )}
        <Card title={a.translationCompletion}>
          <ul className="space-y-4">
            {data.completion.map((c) => (
              <li key={c.locale}>
                <div className="mb-1 flex justify-between text-sm">
                  <span lang={c.locale} className="font-medium">{LOCALE_META[c.locale].name}</span>
                  <span className="text-muted"><bdi>{c.done}/{c.total}</bdi> · <bdi>{c.pct}%</bdi></span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${c.pct}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <Link href="/admin/translations" className="mt-4 inline-block text-sm font-semibold text-brand">{a.translations} →</Link>
        </Card>
        <Card title={a.contentOverview}>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {[
              [a.publishedPages, data.pagesPub],
              [a.draftPages, data.pagesDraft],
              [a.notices, data.entryCounts.notice ?? 0],
              [a.news, data.entryCounts.news ?? 0],
              [a.events, data.entryCounts.event ?? 0],
              [a.programs, data.entryCounts.program ?? 0],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-xl bg-surface-2 p-3">
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="text-xl font-bold"><bdi>{v}</bdi></dd>
              </div>
            ))}
          </dl>
        </Card>
        <Card title={a.recentActivity} className="lg:col-span-2">
          {data.activity.length === 0 ? (
            <p className="text-sm text-muted">{a.noData}</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {data.activity.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><Ltr className="font-mono text-xs">{l.action}</Ltr> {l.entity && <span className="text-muted">· {l.entity} {l.entityId}</span>}</span>
                  <span className="text-xs text-muted">{l.userEmail ?? "—"} · <bdi>{formatDate(l.createdAt, locale, settings.datetime, { time: true, calendar: "gregorian", style: "medium" })}</bdi></span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
