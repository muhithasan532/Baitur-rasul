"use client";

import { useI18n } from "@/components/I18nProvider";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { dict } = useI18n();
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <h1 className="text-2xl font-bold">{dict.errors.errorTitle}</h1>
      <p className="mt-2 text-muted">{dict.errors.errorText}</p>
      <button onClick={reset} className="mt-6 rounded-full bg-brand px-6 py-2.5 font-semibold text-brand-fg">{dict.errors.tryAgain}</button>
    </div>
  );
}
