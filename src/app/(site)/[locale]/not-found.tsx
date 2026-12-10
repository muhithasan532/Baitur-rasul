"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { localePath } from "@/lib/utils";

export default function NotFound() {
  const { dict, locale } = useI18n();
  return (
    <div className="pattern-star-soft mx-auto grid max-w-2xl place-items-center px-4 py-28 text-center">
      <p className="font-display text-7xl font-bold text-brand"><bdi>404</bdi></p>
      <h1 className="mt-4 text-2xl font-bold">{dict.errors.notFoundTitle}</h1>
      <p className="mt-2 text-muted">{dict.errors.notFoundText}</p>
      <Link href={localePath(locale, "/")} className="mt-6 rounded-full bg-brand px-6 py-2.5 font-semibold text-brand-fg">{dict.errors.goHome}</Link>
    </div>
  );
}
