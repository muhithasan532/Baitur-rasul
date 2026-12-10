import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { getAdminLocale } from "@/server/admin";
import { getDict } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/datetime";
import { PageTitle, TableWrap } from "@/components/admin/ui";
import { Ltr } from "@/components/LocalDate";

export default async function AuditPage() {
  await requireUser("audit.view");
  const [settings, locale] = await Promise.all([getSettings(), getAdminLocale()]);
  const a = getDict(locale).admin;
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);
  return (
    <>
      <PageTitle title={a.audit} sub="Latest 200 events. Timestamps are stored in UTC and shown in the configured time zone." />
      <TableWrap>
        <thead>
          <tr><th>{a.date}</th><th>User</th><th>Action</th><th>Entity</th><th>IP</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap text-muted"><bdi>{formatDate(r.createdAt, locale, settings.datetime, { time: true, calendar: "gregorian", style: "medium" })}</bdi></td>
              <td><Ltr>{r.userEmail ?? "—"}</Ltr></td>
              <td><Ltr className="font-mono text-xs">{r.action}</Ltr></td>
              <td className="text-muted">{r.entity} {r.entityId}</td>
              <td className="text-muted"><Ltr>{r.ip}</Ltr></td>
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </>
  );
}
