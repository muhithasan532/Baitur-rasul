import { notFound } from "next/navigation";
import { isLocale, type Locale } from "@/i18n/config";
import { getDict } from "@/i18n/dictionaries";
import { getSettings } from "@/server/settings";

export async function getCtx(localeParam: string) {
  if (!isLocale(localeParam)) notFound();
  const locale: Locale = localeParam;
  return { locale, dict: getDict(locale), settings: await getSettings() };
}
