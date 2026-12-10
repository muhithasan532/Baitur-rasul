"use client";

import { useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { DatePicker } from "@/components/DatePicker";
import { Ltr } from "@/components/LocalDate";
import { applicationSchema, EMPTY_APPLICATION, STEP_FIELDS, normalizeDigits } from "@/lib/application-schema";
import { formatDate } from "@/lib/datetime";
import { localePath, cn } from "@/lib/utils";
import { submitApplication } from "@/app/(site)/actions";

type Values = Record<string, string | boolean>;

const inputCls = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-fg placeholder:text-muted/60 focus:border-brand";

function Field({ id, label, error, required, hint, children }: { id: string; label: string; error?: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
        {required && <span className="ms-1 text-danger" aria-hidden>*</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}

export function ApplicationForm({ open }: { open: boolean }) {
  const { dict, locale, dateSettings } = useI18n();
  const f = dict.form;
  const [step, setStep] = useState(0);
  const [v, setV] = useState<Values>({ ...EMPTY_APPLICATION });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [reference, setReference] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!open) return <p className="rounded-2xl border border-line bg-surface p-8 text-center">{f.closed}</p>;

  const set = (k: string, val: string | boolean) => {
    setV((p) => ({ ...p, [k]: val }));
    setErrors((e) => (e[k] ? { ...e, [k]: "" } : e));
  };
  const msg = (code?: string) => (code ? ((f.err as Record<string, string>)[code] ?? f.err.required) : "");

  function validate(upTo: number): Record<string, string> {
    const r = applicationSchema.safeParse(v);
    const out: Record<string, string> = {};
    if (!r.success) {
      const fields = STEP_FIELDS.slice(0, upTo + 1).flat() as string[];
      for (const issue of r.error.issues) {
        const key = String(issue.path[0]);
        if (fields.includes(key)) out[key] ??= msg(issue.message);
      }
    }
    return out;
  }

  function next() {
    const errs = validate(step);
    const mine = Object.fromEntries(Object.entries(errs).filter(([k]) => (STEP_FIELDS[step] as string[]).includes(k)));
    setErrors(mine);
    if (Object.keys(mine).length) return;
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    setFormError("");
    const errs = validate(3);
    if (Object.keys(errs).length) {
      setErrors(errs);
      const first = STEP_FIELDS.findIndex((fs) => (fs as string[]).some((k) => errs[k]));
      if (first >= 0) setStep(first);
      return;
    }
    start(async () => {
      try {
        const res = await submitApplication(v, locale);
        if (res.ok) {
          setReference(res.reference);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (res.errors._form === "rate") setFormError(f.err.rate);
        else if (res.errors._form === "closed") setFormError(f.closed);
        else {
          const mapped = Object.fromEntries(Object.entries(res.errors).map(([k, c]) => [k, msg(c)]));
          setErrors(mapped);
          const first = STEP_FIELDS.findIndex((fs) => (fs as string[]).some((k) => mapped[k]));
          if (first >= 0) setStep(first);
          setFormError(f.err.generic);
        }
      } catch {
        setFormError(f.err.generic);
      }
    });
  }

  if (reference) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-line bg-surface p-8 text-center shadow-card">
        <CheckCircle2 className="mx-auto size-14 text-ok" aria-hidden />
        <h2 className="mt-4 text-2xl font-bold">{f.successTitle}</h2>
        <p className="mt-3 text-muted">{f.successText}</p>
        <div className="mt-6 rounded-2xl bg-brand-soft p-5">
          <p className="text-sm text-muted">{f.reference}</p>
          <p className="mt-1 text-3xl font-bold tracking-wider text-brand"><Ltr>{reference}</Ltr></p>
        </div>
        <p className="mt-3 text-sm text-muted">{f.keepReference}</p>
        <Link href={localePath(locale, "/")} className="mt-6 inline-flex rounded-full bg-brand px-6 py-2.5 font-semibold text-brand-fg">{dict.common.home}</Link>
      </div>
    );
  }

  const text = (k: string, label: string, opts: { required?: boolean; ltr?: boolean; type?: string; inputMode?: "tel" | "numeric" | "text"; auto?: string; hint?: string } = {}) => (
    <Field id={k} label={label} error={errors[k]} required={opts.required} hint={opts.hint}>
      <input
        id={k}
        name={k}
        type={opts.type ?? "text"}
        inputMode={opts.inputMode}
        autoComplete={opts.auto}
        dir={opts.ltr ? "ltr" : undefined}
        value={String(v[k] ?? "")}
        onChange={(e) => set(k, e.target.value)}
        aria-invalid={!!errors[k]}
        aria-describedby={errors[k] ? `${k}-err` : undefined}
        className={cn(inputCls, opts.ltr && "text-start", errors[k] && "border-danger")}
      />
    </Field>
  );

  const hifz = String(v.hifzStatus);
  const dobLabels = { day: locale === "bn" ? "দিন" : locale === "ar" ? "اليوم" : "Day", month: locale === "bn" ? "মাস" : locale === "ar" ? "الشهر" : "Month", year: f.year };

  function onDob(val: string) {
    set("dob", val);
    if (val) {
      const [y, m, d] = val.split("-").map(Number);
      const now = new Date();
      let age = now.getFullYear() - y;
      if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
      if (age >= 0) set("age", String(age));
    }
  }

  const summary = (i: number, title: string, rows: [string, ReactNode][]) => (
    <section key={i} className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="font-bold text-brand">{title}</h3>
        <button type="button" onClick={() => setStep(i)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">
          <Pencil className="size-3.5" aria-hidden /> {f.edit}
        </button>
      </div>
      <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.filter(([, val]) => val !== "").map(([k, val], j) => (
          <div key={j}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="font-medium break-words">{val || f.notProvided}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
  const s = (k: string) => String(v[k] ?? "");
  const addr = [s("houseNo"), s("roadArea"), s("postOffice"), s("thana"), s("district"), s("division")].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-3xl">
      {/* progress */}
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-muted">{f.stepOf.replace("{n}", new Intl.NumberFormat(locale === "bn" ? "bn-BD" : locale === "ar" ? "ar-EG" : "en").format(step + 1)).replace("{total}", new Intl.NumberFormat(locale === "bn" ? "bn-BD" : locale === "ar" ? "ar-EG" : "en").format(5))}</p>
        <div role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step + 1} className="h-2 overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / 5) * 100}%` }} />
        </div>
        <ol className="mt-4 grid grid-cols-5 gap-1 text-center text-[11px] sm:text-xs">
          {f.steps.map((label, i) => (
            <li key={i} className={cn("flex flex-col items-center gap-1", i === step ? "font-bold text-brand" : i < step ? "text-fg" : "text-muted")} aria-current={i === step ? "step" : undefined}>
              <span className={cn("grid size-7 place-items-center rounded-full border text-xs", i < step ? "border-brand bg-brand text-brand-fg" : i === step ? "border-brand text-brand" : "border-line")}>
                {i < step ? <Check className="size-4" aria-hidden /> : <bdi>{new Intl.NumberFormat(locale === "bn" ? "bn-BD" : locale === "ar" ? "ar-EG" : "en").format(i + 1)}</bdi>}
              </span>
              <span className="leading-tight">{label}</span>
            </li>
          ))}
        </ol>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 4) next();
          else submit();
        }}
        className="space-y-6 rounded-3xl border border-line bg-surface p-5 shadow-card sm:p-8"
      >
        {/* honeypot */}
        <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
          <label>Website<input tabIndex={-1} autoComplete="off" value={String(v.website)} onChange={(e) => set("website", e.target.value)} /></label>
        </div>

        {step === 0 && (
          <>
            <h2 className="text-xl font-bold">{f.guardianTitle}</h2>
            {text("guardianName", `১. ${f.guardianName}`.replace(/^১\. /, ""), { required: true, auto: "name" })}
            <fieldset className="space-y-4 rounded-2xl border border-line p-4">
              <legend className="px-2 text-sm font-semibold text-muted">{f.address}</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                {text("houseNo", f.houseNo)}
                {text("roadArea", f.roadArea)}
                {text("postOffice", f.postOffice)}
                {text("thana", f.thana)}
                {text("district", f.district, { required: true })}
                {text("division", f.division)}
              </div>
            </fieldset>
            {text("occupation", f.occupation)}
            {text("workAddress", f.workAddress)}
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-medium">{f.contactNumbers}</legend>
              {text("phoneA", f.phoneA, { required: true, ltr: true, type: "tel", inputMode: "tel", auto: "tel" })}
              {text("phoneB", f.phoneB, { ltr: true, type: "tel", inputMode: "tel" })}
            </fieldset>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-xl font-bold">{f.studentTitle}</h2>
            {text("studentName", f.studentName, { required: true })}
            <Field id="dob" label={f.dob} hint={f.dobHelp}>
              <DatePicker id="dob" value={s("dob")} onChange={onDob} locale={locale} settings={dateSettings} minYear={new Date().getFullYear() - 40} maxYear={new Date().getFullYear()} labels={dobLabels} />
            </Field>
            {text("age", f.age, { required: true, ltr: true, inputMode: "numeric" })}
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="text-xl font-bold">{f.educationTitle}</h2>
            <fieldset className="space-y-4 rounded-2xl border border-line p-4">
              <legend className="px-2 text-sm font-semibold text-brand">{f.maktabHeading}</legend>
              {text("maktabInstitution", f.maktabInstitution)}
              <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                {text("maktabYear", f.year, { ltr: true, inputMode: "numeric" })}
                {text("maktabAddress", f.institutionAddress)}
              </div>
            </fieldset>
            <fieldset className="space-y-4 rounded-2xl border border-line p-4">
              <legend className="px-2 text-sm font-semibold text-brand">{f.hifzStatus}</legend>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={f.hifzStatus}>
                {([["none", f.hifzNone], ["complete", f.hifzComplete], ["partial", f.hifzPartial]] as const).map(([val, label]) => (
                  <label key={val} className={cn("cursor-pointer rounded-full border px-4 py-2 text-sm font-medium", hifz === val ? "border-brand bg-brand text-brand-fg" : "border-line hover:border-brand")}>
                    <input type="radio" name="hifzStatus" value={val} checked={hifz === val} onChange={() => set("hifzStatus", val)} className="sr-only" />
                    {label}
                  </label>
                ))}
              </div>
              {hifz === "complete" && (
                <div className="space-y-4">
                  <p className="text-sm font-semibold">{f.hifzHeading}</p>
                  {text("hifzInstitution", f.hifzInstitution)}
                  <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
                    {text("hifzYear", f.year, { ltr: true, inputMode: "numeric" })}
                    {text("hifzAddress", f.institutionAddress)}
                  </div>
                </div>
              )}
              {hifz === "partial" && (
                <div className="space-y-4">
                  <p className="text-sm font-semibold">{f.partialHeading}</p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {text("paraAmount", f.paraAmount)}
                    {text("partialYear", f.partialYear, { ltr: true, inputMode: "numeric" })}
                  </div>
                  {text("lastInstitution", f.lastInstitution)}
                  {text("lastInstitutionAddress", f.institutionAddress)}
                </div>
              )}
            </fieldset>
            <fieldset className="space-y-4 rounded-2xl border border-line p-4">
              <legend className="px-2 text-sm font-semibold text-brand">{f.otherEducationHeading}</legend>
              <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
                {text("otherEducation", f.otherEducation)}
                {text("otherEducationYear", f.year, { ltr: true, inputMode: "numeric" })}
              </div>
            </fieldset>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className="text-xl font-bold">{f.interviewTitle}</h2>
            <Field id="nesabIdea" label={f.nesabIdea} error={errors.nesabIdea} hint={f.nesabIdeaHelp}>
              <textarea id="nesabIdea" rows={4} value={s("nesabIdea")} onChange={(e) => set("nesabIdea", e.target.value)} className={cn(inputCls, "h-auto py-2")} />
            </Field>
            <div className="rounded-2xl bg-brand-soft p-5">
              <h3 className="mb-2 font-bold text-brand">{f.declarationTitle}</h3>
              <p className="leading-loose">
                {f.declarationBefore} <strong className="rounded bg-surface px-2 py-0.5">{s("studentName") || "……"}</strong> {f.declarationAfter}
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={v.agree === true} onChange={(e) => set("agree", e.target.checked)} className="mt-1.5 size-5 accent-[var(--brand)]" aria-invalid={!!errors.agree} />
              <span>{f.agree}</span>
            </label>
            {errors.agree && <p role="alert" className="text-sm text-danger">{errors.agree}</p>}
            {text("signature", f.signature, { required: true })}
          </>
        )}

        {step === 4 && (
          <>
            <h2 className="text-xl font-bold">{f.reviewTitle}</h2>
            <p className="text-sm text-muted">{f.reviewHelp}</p>
            <div className="space-y-4">
              {summary(0, f.guardianTitle, [
                [f.guardianName, s("guardianName")],
                [f.address, addr],
                [f.occupation, s("occupation")],
                [f.workAddress, s("workAddress")],
                [f.phoneA, s("phoneA") ? <Ltr key="a">{s("phoneA")}</Ltr> : ""],
                [f.phoneB, s("phoneB") ? <Ltr key="b">{s("phoneB")}</Ltr> : ""],
              ])}
              {summary(1, f.studentTitle, [
                [f.studentName, s("studentName")],
                [f.age, <bdi key="age">{s("age")}</bdi>],
                [f.dob, s("dob") ? <bdi key="dob">{formatDate(`${s("dob")}T12:00:00Z`, locale, { ...dateSettings, timezone: "UTC" })}</bdi> : ""],
              ])}
              {summary(2, f.educationTitle, [
                [f.maktabInstitution, [s("maktabInstitution"), s("maktabYear"), s("maktabAddress")].filter(Boolean).join(" · ")],
                [f.hifzStatus, hifz === "complete" ? f.hifzComplete : hifz === "partial" ? f.hifzPartial : f.hifzNone],
                ...(hifz === "complete" ? ([[f.hifzInstitution, [s("hifzInstitution"), s("hifzYear"), s("hifzAddress")].filter(Boolean).join(" · ")]] as [string, ReactNode][]) : []),
                ...(hifz === "partial" ? ([[f.partialHeading, [s("paraAmount"), s("partialYear"), s("lastInstitution"), s("lastInstitutionAddress")].filter(Boolean).join(" · ")]] as [string, ReactNode][]) : []),
                [f.otherEducation, [s("otherEducation"), s("otherEducationYear")].filter(Boolean).join(" · ")],
              ])}
              {summary(3, f.interviewTitle, [
                [f.nesabIdea, s("nesabIdea")],
                [f.signature, s("signature")],
                [f.declarationTitle, v.agree ? dict.common.yes : dict.common.no],
              ])}
            </div>
            <p className="text-xs text-muted">{normalizeDigits("") || f.privacyNote}</p>
          </>
        )}

        {formError && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-2.5 text-sm text-danger">{formError}</p>}

        <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
          <button type="button" onClick={() => setStep((x) => Math.max(0, x - 1))} disabled={step === 0 || pending} className="inline-flex items-center gap-1 rounded-full border border-line px-5 py-2.5 text-sm font-semibold disabled:invisible">
            <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /> {dict.common.back}
          </button>
          <button type="submit" disabled={pending} className="inline-flex items-center gap-1 rounded-full bg-brand px-7 py-2.5 text-sm font-semibold text-brand-fg hover:brightness-110 disabled:opacity-60">
            {step < 4 ? (
              <>
                {dict.common.next} <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
              </>
            ) : pending ? (
              f.submitting
            ) : (
              f.submit
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
