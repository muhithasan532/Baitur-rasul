import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { entries, entryTranslations } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { getAdminLocale } from "@/server/admin";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { LOCALES } from "@/i18n/config";
import { formatDate } from "@/lib/datetime";
import { Badge, PageTitle, TableWrap, btn } from "@/components/admin/ui";
import { Ltr } from "@/components/LocalDate";
import { Plus } from "lucide-react";

const TYPES = ["news", "notice", "event", "program"] as const;

export default async function ContentList({ params }: { params: Promise<{ type: string }> }) {
  await requireUser("content.manage");
  const { type } = await params;
  if (!(TYPES as readonly string[]).includes(type)) notFound();
  const [locale, settings] = await Promise.all([getAdminLocale(), getSettings()]);
  const a = getDict(locale).admin;
  const label = { news: a.news, notice: a.notices, event: a.events, program: a.programs }[type as (typeof TYPES)[number]];
  const rows = await db.select().from(entries).where(eq(entries.type, type)).orderBy(desc(entries.publishedAt));
  const trs = await db.select().from(entryTranslations);
  return (
    <>
      <PageTitle title={label} actions={<Link href={`/admin/content/${type}/new`} className={btn}><Plus className="size-4" /> {a.create}</Link>} />
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-muted">{a.noData}</p>
      ) : (
        <TableWrap>
          <thead>
            <tr><th>{a.title}</th><th>{a.date}</th><th>{a.translationStatus}</th><th>{a.active}</th></tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const mine = trs.filter((t) => t.entryId === e.id);
              return (
                <tr key={e.id}>
                  <td>
                    <Link className="font-semibold text-brand hover:underline" href={`/admin/content/${type}/${e.id}`}>
                      {mine.find((t) => t.locale === "bn")?.title || mine[0]?.title || e.slug}
                    </Link>
                    <div className="text-xs text-muted"><Ltr>{e.slug}</Ltr></div>
                  </td>
                  <td className="whitespace-nowrap text-muted"><bdi>{formatDate(e.publishedAt, locale, settings.datetime, { calendar: "gregorian", style: "medium" })}</bdi></td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {LOCALES.map((l) => {
                        const s = mine.find((t) => t.locale === l)?.status ?? "not_translated";
                        return <span key={l} title={a.tr[s as keyof typeof a.tr]}><Badge tone={s}><Ltr>{l.toUpperCase()}</Ltr></Badge></span>;
                      })}
                    </div>
                  </td>
                  <td>{e.isActive ? <Badge tone="published">{a.active}</Badge> : <Badge tone="draft">—</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
    </>
  );
}
