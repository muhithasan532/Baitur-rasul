import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth";
import { getApplication } from "@/server/applications";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { formatDate } from "@/lib/datetime";
import { applicationGroups } from "@/lib/application-view";
import { PrintButton } from "@/components/admin/ApplicationActions";
import { Ltr } from "@/components/LocalDate";

/** Print / "Save as PDF" view — rendered in Bengali, matching the original paper form. */
export default async function PrintApplication({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("applications.view");
  const { id } = await params;
  const res = Number.isInteger(Number(id)) ? await getApplication(Number(id)) : null;
  if (!res) notFound();
  const settings = await getSettings();
  const dict = getDict("bn");
  const { app } = res;
  const groups = applicationGroups(app.data, dict, "bn", settings.datetime);
  return (
    <article lang="bn" className="mx-auto max-w-3xl rounded-2xl border border-line bg-white p-8 text-black print:border-0 print:p-0">
      <div className="no-print mb-6 flex justify-end"><PrintButton label="Print / Save as PDF" /></div>
      <header className="mb-6 border-b-2 border-black pb-4 text-center">
        <h1 className="text-xl font-bold">{dict.brand.name}</h1>
        <p className="text-sm">{dict.brand.tagline}</p>
        <h2 className="mt-3 text-lg font-bold underline">{dict.form.title}</h2>
        <p className="mt-2 text-sm">
          ক্রমিক নং: <Ltr className="font-mono font-bold">{app.reference}</Ltr> · তারিখ: <bdi>{formatDate(app.createdAt, "bn", settings.datetime, { calendar: "gregorian" })}</bdi>
        </p>
      </header>
      {groups.map((g) => (
        <section key={g.title} className="mb-5 break-inside-avoid">
          <h3 className="mb-2 border-b border-black/40 pb-1 font-bold">{g.title}</h3>
          <table className="w-full text-sm">
            <tbody>
              {g.rows.map(([k, v], i) => (
                <tr key={i} className="align-top">
                  <td className="w-2/5 py-1 pe-3 font-medium">{k}</td>
                  <td className="py-1 whitespace-pre-wrap">{v || "………………"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      <p className="mt-6 text-sm leading-loose">
        {dict.form.declarationBefore} <b>{app.studentName}</b> {dict.form.declarationAfter}
      </p>
      <div className="mt-12 text-end text-sm">
        <p>………………………………</p>
        <p>নিবেদক: {String(app.data.signature ?? "")}</p>
      </div>
    </article>
  );
}
