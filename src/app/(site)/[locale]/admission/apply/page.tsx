import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/site/Parts";
import { ApplicationForm } from "@/components/site/ApplicationForm";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";
import { localePath } from "@/lib/utils";
import { ShieldCheck } from "lucide-react";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  return buildMetadata({ locale, path: "/admission/apply", title: dict.form.title });
}

export default async function ApplyPage({ params }: P) {
  const { locale: l } = await params;
  const { locale, dict, settings } = await getCtx(l);
  return (
    <>
      <PageHeader
        title={dict.form.title}
        description={dict.form.intro}
        locale={locale}
        dict={dict}
        crumbs={[{ label: dict.common.applyNow }]}
      />
      <Container className="py-10 sm:py-14">
        <ApplicationForm open={settings.admission.open} />
        <p className="mx-auto mt-6 flex max-w-3xl items-center justify-center gap-2 text-center text-sm text-muted">
          <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden />
          {dict.form.privacyNote}{" "}
          <a href={localePath(locale, "/privacy")} className="underline">
            {locale === "bn" ? "গোপনীয়তা নীতি" : locale === "ar" ? "سياسة الخصوصية" : "Privacy policy"}
          </a>
        </p>
      </Container>
    </>
  );
}
