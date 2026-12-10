import Link from "next/link";
import { Download } from "lucide-react";
import { requireUser } from "@/server/auth";
import { listApplications } from "@/server/applications";
import { getAdminLocale } from "@/server/admin";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/datetime";
import { Badge, PageTitle, TableWrap, btn, btnGhost, inp } from "@/components/admin/ui";
import { APPLICATION_STATUSES } from "@/server/permissions";
import { Ltr } from "@/components/LocalDate";

type SP = { q?: string; status?: string; from?: string; to?: string; page?: string };

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<SP> }) {
  await requireUser("applications.view");
  const sp = await searchParams;
  const [locale, settings] = await Promise.all([getAdminLocale(), getSettings()]);
  const a = getDict(locale).admin;
  const from = sp.from ? new Date(`${sp.from}T00:00:00Z`) : undefined;
  const to = sp.to ? new Date(`${sp.to}T23:59:59Z`) : undefined;
  const { rows, total, page, pageSize } = await listApplications({ q: sp.q, status: sp.status, from, to, page: Number(sp.page) || 1, includeArchived: sp.status === "archived" });
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const qs = (p: number) => new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.from ? { from: sp.from } : {}), ...(sp.to ? { to: sp.to } : {}), page: String(p) }).toString();
  const exportQs = new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(sp.status ? { status: sp.status } : {}), ...(sp.from ? { from: sp.from } : {}), ...(sp.to ? { to: sp.to } : {}) }).toString();
  return (
    <>
      <PageTitle
        title={a.applications}
        sub={`${total}`}
        actions={<a href={`/api/admin/applications/export?${exportQs}`} className={btnGhost}><Download className="size-4" /> {a.exportCsv}</a>}
      />
      <form method="get" className="mb-4 grid gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <input name="q" defaultValue={sp.q} placeholder={`${a.search}: ${a.name} / ${a.applications} # / tel`} className={inp} aria-label={a.search} />
        <select name="status" defaultValue={sp.status ?? ""} className={inp} aria-label={a.status}>
          <option value="">{a.all}</option>
          {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{a.appStatus[s]}</option>)}
        </select>
        <input type="date" name="from" defaultValue={sp.from} className={inp} aria-label="From" dir="ltr" />
        <input type="date" name="to" defaultValue={sp.to} className={inp} aria-label="To" dir="ltr" />
        <button className={btn}>{a.filter}</button>
      </form>
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-muted">{a.noData}</p>
      ) : (
        <TableWrap>
          <thead>
            <tr><th>#</th><th>{a.name}</th><th>Tel</th><th>{a.date}</th><th>{a.status}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap"><Link href={`/admin/applications/${r.id}`} className="font-mono text-xs font-semibold text-brand hover:underline"><Ltr>{r.reference}</Ltr></Link></td>
                <td>
                  <Link href={`/admin/applications/${r.id}`} className="font-semibold hover:text-brand">{r.studentName}</Link>
                  <div className="text-xs text-muted">{r.guardianName}</div>
                </td>
                <td className="text-muted"><Ltr>{r.phone}</Ltr></td>
                <td className="whitespace-nowrap text-muted"><bdi>{formatDate(r.createdAt, locale, settings.datetime, { time: true, calendar: "gregorian", style: "medium" })}</bdi></td>
                <td><Badge tone={r.status}>{a.appStatus[r.status as keyof typeof a.appStatus] ?? r.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      {pages > 1 && (
        <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
          {page > 1 && <Link className={btnGhost} href={`?${qs(page - 1)}`}>←</Link>}
          <span className="text-muted"><bdi>{page}</bdi> / <bdi>{pages}</bdi></span>
          {page < pages && <Link className={btnGhost} href={`?${qs(page + 1)}`}>→</Link>}
        </nav>
      )}
    </>
  );
}
