import { formatDate, type DateSettings } from "@/lib/datetime";
import type { Locale } from "@/i18n/config";

/** Renders a UTC instant as a localised date (Gregorian/Hijri per site settings) with bidi isolation. */
export function LocalDate({
  value,
  locale,
  settings,
  time,
  calendar,
  className,
}: {
  value: Date | string | null | undefined;
  locale: Locale;
  settings: DateSettings;
  time?: boolean;
  calendar?: "gregorian" | "hijri" | "both";
  className?: string;
}) {
  if (!value) return null;
  const d = new Date(value);
  return (
    <time dateTime={d.toISOString()} className={className}>
      <bdi>{formatDate(d, locale, settings, { time, calendar })}</bdi>
    </time>
  );
}

/** Isolate LTR runs (phone numbers, emails, URLs, reference codes) inside RTL/Bengali text. */
export function Ltr({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={className} style={{ unicodeBidi: "isolate" }}>
      {children}
    </bdi>
  );
}
