import { notFound } from "next/navigation";
import { requireUser, can } from "@/server/auth";
import { getApplication } from "@/server/applications";
import { getAdminLocale } from "@/server/admin";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { formatDate, utcToZonedParts } from "@/lib/datetime";
import { applicationGroups } from "@/lib/application-view";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { ApplicationActions } from "@/components/admin/ApplicationActions";
import { Ltr } from "@/components/LocalDate";

export default async function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("applications.view");
  const { id } = await params;
  const num = Number(id);
  if (!Number.isInteger(num)) notFound();
  const res = await getApplication(num);
  if (!res) notFound();
  const { app, notes } = res;
  const [locale, settings] = await Promise.all([getAdminLocale(), getSettings()]);
  const dict = getDict(locale);
  const a = dict.admin;
  const groups = applicationGroups(app.data, dict, locale, settings.datetime);
  const ds = settings.datetime;
  return (
    <>
      <PageTitle
        title={app.studentName}
        sub={<><Ltr className="font-mono">{app.reference}</Ltr> · <bdi>{formatDate(app.createdAt, locale, ds, { time: true, calendar: "both", style: "medium" })}</bdi></>}
        actions={<Badge tone={app.status}>{a.appStatus[app.status as keyof typeof a.appStatus]}</Badge>}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          {app.interviewAt && (
            <p className="rounded-xl bg-brand/10 px-4 py-2 text-sm font-semibold text-brand">
              {a.appStatus.interview_scheduled}: <bdi>{formatDate(app.interviewAt, locale, ds, { time: true, style: "long" })}</bdi>
            </p>
          )}
          {groups.map((g) => (
            <Card key={g.title} title={g.title}>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {g.rows.map(([k, v], i) => (
                  <div key={i} className={k.startsWith("১১") || k.startsWith("২.") || k.startsWith("৪.") ? "sm:col-span-2" : ""}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="whitespace-pre-wrap break-words font-medium">{v || "—"}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ))}
          <Card title={a.notes}>
            {notes.length === 0 ? (
              <p className="text-sm text-muted">{a.noData}</p>
            ) : (
              <ul className="space-y-3">
                {notes.map((n) => (
                  <li key={n.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                    <p className="whitespace-pre-wrap">{n.body}</p>
                    <p className="mt-1 text-xs text-muted">{n.author ?? "—"} · <bdi>{formatDate(n.createdAt, locale, ds, { time: true, calendar: "gregorian", style: "medium" })}</bdi></p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <ApplicationActions id={app.id} status={app.status} interview={utcToZonedParts(app.interviewAt, ds.timezone)} canManage={can(user, "applications.manage")} />
      </div>
    </>
  );
}
