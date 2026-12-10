import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { pages, pageTranslations } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { getAdminLocale } from "@/server/admin";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { LOCALES } from "@/i18n/config";
import { formatDate } from "@/lib/datetime";
import { Badge, PageTitle, TableWrap } from "@/components/admin/ui";
import { NewPageForm } from "@/components/admin/PageBuilder";
import { Ltr } from "@/components/LocalDate";

export default async function PagesList() {
  await requireUser("pages.manage");
  const [locale, settings] = await Promise.all([getAdminLocale(), getSettings()]);
  const a = getDict(locale).admin;
  const rows = await db.select().from(pages).orderBy(asc(pages.slug));
  const trs = await db.select().from(pageTranslations);
  return (
    <>
      <PageTitle title={a.pages} sub="Section-based pages. Home, About, Admission and every other page is built from reusable sections." />
      <div className="mb-6"><NewPageForm /></div>
      <TableWrap>
        <thead>
          <tr><th>{a.title}</th><th>{a.slug}</th><th>{a.status}</th><th>{a.translationStatus}</th><th>{a.updated}</th></tr>
        </thead>
        <tbody>
          {rows.map((p) => {
            const mine = trs.filter((t) => t.pageId === p.id);
            return (
              <tr key={p.id}>
                <td><Link className="font-semibold text-brand hover:underline" href={`/admin/pages/${p.id}`}>{mine.find((t) => t.locale === "bn")?.title || mine[0]?.title || p.slug}</Link></td>
                <td className="text-muted"><Ltr>/{p.slug === "home" ? "" : p.slug}</Ltr></td>
                <td><Badge tone={p.status}>{p.status === "published" ? a.tr.published : a.tr.draft}</Badge></td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {LOCALES.map((l) => {
                      const s = mine.find((t) => t.locale === l)?.status ?? "not_translated";
                      return <span key={l} title={a.tr[s as keyof typeof a.tr]}><Badge tone={s}><Ltr>{l.toUpperCase()}</Ltr></Badge></span>;
                    })}
                  </div>
                </td>
                <td className="text-muted"><bdi>{formatDate(p.updatedAt, locale, settings.datetime, { calendar: "gregorian", style: "medium" })}</bdi></td>
              </tr>
            );
          })}
        </tbody>
      </TableWrap>
    </>
  );
}

