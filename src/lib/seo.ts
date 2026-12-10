import type { Metadata } from "next";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { siteUrl } from "./utils";

export function buildMetadata(opts: {
  locale: Locale;
  path: string; // without locale, e.g. "/about" or ""
  title: string;
  description?: string;
  image?: string | null;
  locales?: Locale[]; // locales that have a published translation (for hreflang)
  type?: "website" | "article";
}): Metadata {
  const base = siteUrl();
  const path = opts.path === "/" ? "" : opts.path;
  const langs: Record<string, string> = {};
  for (const l of opts.locales?.length ? opts.locales : LOCALES) langs[l] = `${base}/${l}${path}`;
  langs["x-default"] = `${base}/bn${path}`;
  const img = opts.image ? (opts.image.startsWith("http") ? opts.image : `${base}${opts.image}`) : undefined;
  return {
    metadataBase: new URL(base),
    title: opts.title,
    description: opts.description || undefined,
    alternates: { canonical: `${base}/${opts.locale}${path}`, languages: langs },
    openGraph: {
      title: opts.title,
      description: opts.description || undefined,
      url: `${base}/${opts.locale}${path}`,
      locale: LOCALE_META[opts.locale].ogLocale,
      type: opts.type ?? "website",
      images: img ? [{ url: img }] : undefined,
    },
    twitter: { card: img ? "summary_large_image" : "summary", title: opts.title, description: opts.description || undefined },
  };
}
