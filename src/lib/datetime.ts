/**
 * Centralised date/time formatting.
 * - Database holds UTC instants only. Everything here converts for display.
 * - Supports Gregorian + Hijri (Umm al-Qura via Intl) with a configurable day adjustment,
 *   configurable time zone and numeral system.
 * - A calculated Hijri date is NOT an official moon-sighting announcement.
 */
import type { Locale } from "@/i18n/config";

export type CalendarPref = "gregorian" | "hijri" | "both";
export type DateSettings = {
  calendar: CalendarPref;
  hijriAdjust: number; // days, -3..+3
  timezone: string; // IANA
  numerals: "native" | "latin";
};

export const DEFAULT_DATE_SETTINGS: DateSettings = {
  calendar: "gregorian",
  hijriAdjust: 0,
  timezone: "Asia/Dhaka",
  numerals: "native",
};

const BASE: Record<Locale, string> = { bn: "bn-BD", en: "en-GB", ar: "ar-EG" };
const HIJRI_BASE: Record<Locale, string> = { bn: "bn-BD", en: "en", ar: "ar-SA" };

function tag(locale: Locale, hijri: boolean, numerals: DateSettings["numerals"]) {
  const base = hijri ? HIJRI_BASE[locale] : BASE[locale];
  const ext: string[] = [];
  if (hijri) ext.push("ca-islamic-umalqura");
  if (numerals === "latin") ext.push("nu-latn");
  return ext.length ? `${base}-u-${ext.join("-")}` : base;
}

function toDate(v: Date | string | number): Date {
  return v instanceof Date ? v : new Date(v);
}

export type DateStyle = "long" | "medium" | "short";

export function formatGregorian(
  v: Date | string | number,
  locale: Locale,
  s: DateSettings = DEFAULT_DATE_SETTINGS,
  opts: { time?: boolean; style?: DateStyle; weekday?: boolean } = {},
): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return "";
  const style = opts.style ?? "long";
  const o: Intl.DateTimeFormatOptions = {
    timeZone: s.timezone,
    day: "numeric",
    month: style === "short" ? "numeric" : style === "medium" ? "short" : "long",
    year: "numeric",
  };
  if (opts.weekday) o.weekday = "long";
  if (opts.time) {
    o.hour = "numeric";
    o.minute = "2-digit";
  }
  return new Intl.DateTimeFormat(tag(locale, false, s.numerals), o).format(d);
}

export function formatHijri(
  v: Date | string | number,
  locale: Locale,
  s: DateSettings = DEFAULT_DATE_SETTINGS,
  opts: { style?: DateStyle } = {},
): string {
  const d = toDate(v);
  if (isNaN(d.getTime())) return "";
  const shifted = new Date(d.getTime() + (s.hijriAdjust || 0) * 86400000);
  const style = opts.style ?? "long";
  const out = new Intl.DateTimeFormat(tag(locale, true, s.numerals), {
    timeZone: s.timezone,
    day: "numeric",
    month: style === "short" ? "numeric" : style === "medium" ? "short" : "long",
    year: "numeric",
  }).format(shifted);
  // Intl era names are inconsistent across locales; use explicit suffixes.
  const clean = out.replace(/\s*(AH|هـ|যুগ|এএইচ)\s*$/u, "").trim();
  const suffix = locale === "ar" ? "هـ" : locale === "bn" ? "হিজরি" : "AH";
  return `${clean} ${suffix}`;
}

/** Format according to the admin-configured calendar preference. */
export function formatDate(
  v: Date | string | number,
  locale: Locale,
  s: DateSettings = DEFAULT_DATE_SETTINGS,
  opts: { time?: boolean; style?: DateStyle; calendar?: CalendarPref; weekday?: boolean } = {},
): string {
  const cal = opts.calendar ?? s.calendar;
  const g = () => formatGregorian(v, locale, s, opts);
  const h = () => formatHijri(v, locale, s, opts);
  if (cal === "hijri") return opts.time ? `${h()} · ${formatTime(v, locale, s)}` : h();
  if (cal === "both") return `${g()} · ${h()}`;
  return g();
}

export function formatTime(v: Date | string | number, locale: Locale, s: DateSettings = DEFAULT_DATE_SETTINGS) {
  const d = toDate(v);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(tag(locale, false, s.numerals), {
    timeZone: s.timezone,
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

export function formatNumber(n: number | string, locale: Locale, s: DateSettings = DEFAULT_DATE_SETTINGS) {
  const num = typeof n === "string" ? Number(n) : n;
  if (Number.isNaN(num)) return String(n);
  const base = BASE[locale];
  return new Intl.NumberFormat(s.numerals === "latin" ? `${base}-u-nu-latn` : base).format(num);
}

export function monthNames(locale: Locale, s: DateSettings = DEFAULT_DATE_SETTINGS): string[] {
  const f = new Intl.DateTimeFormat(tag(locale, false, s.numerals), { month: "long", timeZone: "UTC" });
  return Array.from({ length: 12 }, (_, i) => f.format(new Date(Date.UTC(2021, i, 15))));
}

/* --------------------------- time zone conversion --------------------------- */

/** Offset (ms) of `tz` relative to UTC at the given instant. */
function tzOffsetMs(instant: Date, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** "2026-12-10" + "14:30" in `tz` → UTC Date. */
export function zonedToUtc(date: string, time: string, tz: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [hh, mm] = /^(\d{1,2}):(\d{2})$/.test(time || "") ? time.split(":").map(Number) : [0, 0];
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], hh, mm);
  const off1 = tzOffsetMs(new Date(guess), tz);
  const off2 = tzOffsetMs(new Date(guess - off1), tz);
  return new Date(guess - off2);
}

/** UTC instant → {date:"YYYY-MM-DD", time:"HH:mm"} in `tz`. */
export function utcToZonedParts(v: Date | string | null | undefined, tz: string): { date: string; time: string } {
  if (!v) return { date: "", time: "" };
  const d = toDate(v);
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(d);
  const g = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

export const TIMEZONES = [
  "Asia/Dhaka",
  "UTC",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Europe/London",
  "America/New_York",
  "Asia/Kuala_Lumpur",
];
