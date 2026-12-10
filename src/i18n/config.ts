export const LOCALES = ["bn", "en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "bn";

export const LOCALE_META: Record<Locale, { name: string; dir: "ltr" | "rtl"; htmlLang: string; ogLocale: string }> = {
  bn: { name: "বাংলা", dir: "ltr", htmlLang: "bn", ogLocale: "bn_BD" },
  en: { name: "English", dir: "ltr", htmlLang: "en", ogLocale: "en_US" },
  ar: { name: "العربية", dir: "rtl", htmlLang: "ar", ogLocale: "ar_AR" },
};

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

export const LOCALE_COOKIE = "br-locale";
export const ADMIN_LOCALE_COOKIE = "br-admin-lang";

/** Content fallback order: requested → site default → the rest. */
export function fallbackChain(locale: Locale): Locale[] {
  return [locale, DEFAULT_LOCALE, "en", "bn", "ar"].filter(
    (v, i, a) => a.indexOf(v) === i,
  ) as Locale[];
}

export type TranslationStatus = "not_translated" | "draft" | "review" | "published";
export const TRANSLATION_STATUSES: TranslationStatus[] = ["not_translated", "draft", "review", "published"];

/** Pick the first locale in the fallback chain that has a value accepted by `ok`. */
export function pickByLocale<T>(
  map: Partial<Record<Locale, T>>,
  locale: Locale,
  ok: (v: T) => boolean = (v) => v !== undefined && v !== null && v !== ("" as unknown as T),
): { value: T; locale: Locale; isFallback: boolean } | null {
  for (const l of fallbackChain(locale)) {
    const v = map[l];
    if (v !== undefined && ok(v)) return { value: v, locale: l, isFallback: l !== locale };
  }
  return null;
}

/** Read a {bn,en,ar} text object with fallback. Never returns undefined. */
export function t3(obj: Partial<Record<Locale, string>> | null | undefined, locale: Locale): string {
  if (!obj) return "";
  return pickByLocale(obj as Partial<Record<Locale, string>>, locale, (v) => !!v && v.trim() !== "")?.value ?? "";
}
