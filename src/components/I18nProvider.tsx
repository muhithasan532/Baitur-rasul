"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dict } from "@/i18n/dictionaries";
import type { DateSettings } from "@/lib/datetime";

type Ctx = { locale: Locale; dict: Dict; dateSettings: DateSettings };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children, ...value }: Ctx & { children: ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}
