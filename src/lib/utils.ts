import type { Locale } from "@/i18n/config";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function isExternal(href: string) {
  return /^(https?:|mailto:|tel:)/i.test(href);
}

/** Prefix an internal path with the locale. External links are returned unchanged. */
export function localePath(locale: Locale, href: string) {
  if (isExternal(href)) return href;
  const p = href.startsWith("/") ? href : `/${href}`;
  return p === "/" ? `/${locale}` : `/${locale}${p}`;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function slugify(s: string) {
  const base = s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u0980-\u09FF\u0600-\u06FF]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || `item-${Date.now().toString(36)}`;
}

export function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
