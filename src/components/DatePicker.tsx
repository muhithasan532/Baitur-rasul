"use client";

import { useMemo } from "react";
import { formatHijri, monthNames, type DateSettings } from "@/lib/datetime";
import type { Locale } from "@/i18n/config";

/**
 * Localised date picker (day / month-name / year) that works the same in LTR and RTL and shows
 * the equivalent Hijri date. Value format: "YYYY-MM-DD" ('' when empty).
 */
export function DatePicker({
  value,
  onChange,
  locale,
  settings,
  minYear,
  maxYear,
  labels,
  id,
  showHijri = true,
}: {
  value: string;
  onChange: (v: string) => void;
  locale: Locale;
  settings: DateSettings;
  minYear?: number;
  maxYear?: number;
  labels: { day: string; month: string; year: string };
  id?: string;
  showHijri?: boolean;
}) {
  const nowYear = new Date().getFullYear();
  const lo = minYear ?? nowYear - 60;
  const hi = maxYear ?? nowYear + 5;
  const [y, m, d] = value ? value.split("-").map(Number) : [0, 0, 0];
  const months = useMemo(() => monthNames(locale, settings), [locale, settings]);
  const nf = useMemo(
    () => new Intl.NumberFormat(locale === "bn" ? "bn-BD" : locale === "ar" ? "ar-EG" : "en-GB", { useGrouping: false }),
    [locale],
  );
  const num = (n: number) => (settings.numerals === "latin" ? String(n) : nf.format(n));
  const daysInMonth = y && m ? new Date(Date.UTC(y, m, 0)).getUTCDate() : 31;

  function update(ny: number, nm: number, nd: number) {
    if (!ny && !nm && !nd) return onChange("");
    const yy = ny || nowYear;
    const mm = nm || 1;
    const maxD = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
    const dd = Math.min(nd || 1, maxD);
    onChange(`${String(yy).padStart(4, "0")}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`);
  }

  const years: number[] = [];
  for (let i = hi; i >= lo; i--) years.push(i);
  const sel = "h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm focus:border-brand";

  return (
    <div>
      <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
        <select id={id} aria-label={labels.day} className={sel} value={d || ""} onChange={(e) => update(y, m, Number(e.target.value))}>
          <option value="">{labels.day}</option>
          {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {num(n)}
            </option>
          ))}
        </select>
        <select aria-label={labels.month} className={sel} value={m || ""} onChange={(e) => update(y, Number(e.target.value), d)}>
          <option value="">{labels.month}</option>
          {months.map((name, i) => (
            <option key={i} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select aria-label={labels.year} className={sel} value={y || ""} onChange={(e) => update(Number(e.target.value), m, d)}>
          <option value="">{labels.year}</option>
          {years.map((n) => (
            <option key={n} value={n}>
              {num(n)}
            </option>
          ))}
        </select>
      </div>
      {showHijri && y > 0 && m > 0 && d > 0 && (
        <p className="mt-1.5 text-xs text-muted">
          <bdi>{formatHijri(new Date(Date.UTC(y, m - 1, d, 12)), locale, { ...settings, timezone: "UTC", hijriAdjust: 0 })}</bdi>
        </p>
      )}
    </div>
  );
}
