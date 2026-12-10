import Link from "next/link";
import { requireUser } from "@/server/auth";
import { getAdminLocale, getTranslationMatrix } from "@/server/admin";
import { getDict } from "@/i18n/dictionaries";
import { LOCALES, LOCALE_META } from "@/i18n/config";
import { Badge, PageTitle, TableWrap } from "@/components/admin/ui";

export default async function TranslationsPage({ searchParams }: { searchParams: Promise<{ missing?: string }> }) {
  await requireUser();
  const sp = await searchParams;
  const locale = await getAdminLocale();
  const a = getDict(locale).admin;
  let rows = await getTranslationMatrix();
  if (sp.missing) rows = rows.filter((r) => LOCALES.some((l) => r.status[l] !== "published"));
  return (
    <>
      <PageTitle
        title={a.translations}
        sub="Every item with its translation status per language. Nothing is ever auto-translated or auto-published."
        actions={
          <Link href={sp.missing ? "/admin/translations" : "/admin/translations?missing=1"} className="inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-medium hover:border-brand">
            {sp.missing ? a.all : a.missing}
          </Link>
        }
      />
      <TableWrap>
        <thead>
          <tr>
            <th>{a.title}</th>
            <th>Type</th>
            {LOCALES.map((l) => (
              <th key={l} lang={l}>{LOCALE_META[l].name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.kind}-${r.id}`}>
              <td><Link href={r.href} className="font-semibold text-brand hover:underline">{r.label}</Link></td>
              <td className="text-muted">{r.type}</td>
              {LOCALES.map((l) => (
                <td key={l}><Badge tone={r.status[l]}>{a.tr[r.status[l] as keyof typeof a.tr]}</Badge></td>
              ))}
            </tr>
          ))}
        </tbody>
      </TableWrap>
    </>
  );
}
