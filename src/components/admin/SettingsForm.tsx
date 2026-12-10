"use client";

import { useState } from "react";
import { saveSettings } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { LOCALES, LOCALE_META } from "@/i18n/config";
import { TIMEZONES, formatDate } from "@/lib/datetime";
import type { SiteSettings } from "@/server/settings";
import { Card, Field, btn, btnGhost, inp, area } from "./ui";
import { L3Field, MediaPicker, Msg, useRun } from "./bits";

type Tab = "site" | "contact" | "social" | "map" | "datetime" | "theme" | "admission";
const TABS: [Tab, string][] = [["site", "Site & branding"], ["contact", "Contact"], ["social", "Social links"], ["map", "Map"], ["datetime", "Dates & time"], ["theme", "Public theme"], ["admission", "Admissions"]];

export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const { dict } = useI18n();
  const [s, setS] = useState(initial);
  const [tab, setTab] = useState<Tab>("site");
  const [lat, setLat] = useState(initial.map.lat === null ? "" : String(initial.map.lat));
  const [lng, setLng] = useState(initial.map.lng === null ? "" : String(initial.map.lng));
  const { pending, msg, run } = useRun();
  const up = <K extends Tab>(k: K, patch: Partial<SiteSettings[K]>) => setS((p) => ({ ...p, [k]: { ...p[k], ...patch } }));
  const save = () => {
    const value: unknown = tab === "map" ? { ...s.map, lat: lat.trim() === "" ? null : Number(lat), lng: lng.trim() === "" ? null : Number(lng), zoom: Number(s.map.zoom) } : s[tab];
    run(() => saveSettings(tab, value), dict.admin.saved);
  };
  const now = new Date();

  return (
    <div className="space-y-4">
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? btn : btnGhost} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      <Card>
        <div className="space-y-5">
          {tab === "site" && (
            <>
              <L3Field label="Institution name" value={s.site.name} onChange={(name) => up("site", { name })} />
              <L3Field label="Tagline" value={s.site.tagline} onChange={(tagline) => up("site", { tagline })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <MediaPicker label="Logo (light)" value={s.site.logoUrl} onChange={(logoUrl) => up("site", { logoUrl })} />
                <MediaPicker label="Logo (dark mode, optional)" value={s.site.logoDarkUrl} onChange={(logoDarkUrl) => up("site", { logoDarkUrl })} />
                <MediaPicker label="Favicon" value={s.site.faviconUrl} onChange={(faviconUrl) => up("site", { faviconUrl })} />
                <MediaPicker label="Social sharing image (Open Graph)" value={s.site.ogImage} onChange={(ogImage) => up("site", { ogImage })} />
              </div>
            </>
          )}
          {tab === "contact" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone"><input dir="ltr" className={inp} value={s.contact.phone} onChange={(e) => up("contact", { phone: e.target.value })} /></Field>
                <Field label="Second phone"><input dir="ltr" className={inp} value={s.contact.phone2} onChange={(e) => up("contact", { phone2: e.target.value })} /></Field>
                <Field label="WhatsApp (international format, digits only)"><input dir="ltr" className={inp} value={s.contact.whatsapp} onChange={(e) => up("contact", { whatsapp: e.target.value })} /></Field>
                <Field label="Email"><input dir="ltr" type="email" className={inp} value={s.contact.email} onChange={(e) => up("contact", { email: e.target.value })} /></Field>
                <Field label="Website"><input dir="ltr" className={inp} value={s.contact.website} onChange={(e) => up("contact", { website: e.target.value })} /></Field>
              </div>
              <L3Field label="Address" value={s.contact.address} onChange={(address) => up("contact", { address })} />
              <L3Field label="Principal / Muhtamim" value={s.contact.head} onChange={(head) => up("contact", { head })} />
              <fieldset className="space-y-1.5">
                <legend className="mb-1 text-xs font-semibold text-muted">How to reach us (directions)</legend>
                {LOCALES.map((l) => (
                  <textarea key={l} rows={4} lang={l} dir={LOCALE_META[l].dir} placeholder={LOCALE_META[l].name} className={area} value={s.contact.directions[l] ?? ""} onChange={(e) => up("contact", { directions: { ...s.contact.directions, [l]: e.target.value } })} />
                ))}
              </fieldset>
            </>
          )}
          {tab === "social" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {(["facebook", "youtube", "twitter", "instagram"] as const).map((k) => (
                <Field key={k} label={k}><input dir="ltr" className={inp} placeholder="https://…" value={s.social[k]} onChange={(e) => up("social", { [k]: e.target.value })} /></Field>
              ))}
            </div>
          )}
          {tab === "map" && (
            <>
              <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">Enter only <b>verified</b> coordinates (e.g. read from Google Maps by right-clicking the madrasa building). Leave both empty to show the address with search links instead of a map.</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Latitude"><input dir="ltr" inputMode="decimal" className={inp} value={lat} onChange={(e) => setLat(e.target.value)} placeholder="e.g. 23.7xxxx" /></Field>
                <Field label="Longitude"><input dir="ltr" inputMode="decimal" className={inp} value={lng} onChange={(e) => setLng(e.target.value)} placeholder="e.g. 90.3xxxx" /></Field>
                <Field label="Zoom (1–19)"><input dir="ltr" type="number" min={1} max={19} className={inp} value={s.map.zoom} onChange={(e) => up("map", { zoom: Number(e.target.value) })} /></Field>
              </div>
              <L3Field label="Marker label" value={s.map.label} onChange={(label) => up("map", { label })} />
              <p className="text-xs text-muted">Provider: OpenStreetMap + Leaflet. The address above is used for “Open in Google Maps” links.</p>
            </>
          )}
          {tab === "datetime" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Calendar shown on the website">
                  <select className={inp} value={s.datetime.calendar} onChange={(e) => up("datetime", { calendar: e.target.value as SiteSettings["datetime"]["calendar"] })}>
                    <option value="gregorian">Gregorian</option>
                    <option value="hijri">Hijri</option>
                    <option value="both">Both (Gregorian · Hijri)</option>
                  </select>
                </Field>
                <Field label="Hijri adjustment (days)" hint="Calculated Hijri dates are not an official moon-sighting announcement. Adjust ±3 days to match local sighting.">
                  <select className={inp} value={s.datetime.hijriAdjust} onChange={(e) => up("datetime", { hijriAdjust: Number(e.target.value) })}>
                    {[-3, -2, -1, 0, 1, 2, 3].map((n) => <option key={n} value={n}>{n > 0 ? `+${n}` : n}</option>)}
                  </select>
                </Field>
                <Field label="Time zone (display)" hint="Timestamps are always stored in UTC.">
                  <select className={inp} value={s.datetime.timezone} onChange={(e) => up("datetime", { timezone: e.target.value })}>
                    {(TIMEZONES.includes(s.datetime.timezone) ? TIMEZONES : [s.datetime.timezone, ...TIMEZONES]).map((t) => <option key={t}>{t}</option>)}
                  </select>
                </Field>
                <Field label="Numerals">
                  <select className={inp} value={s.datetime.numerals} onChange={(e) => up("datetime", { numerals: e.target.value as "native" | "latin" })}>
                    <option value="native">Native (বাংলা ১২৩ · العربية ١٢٣)</option>
                    <option value="latin">Latin (123)</option>
                  </select>
                </Field>
              </div>
              <div className="rounded-xl bg-surface-2 p-4 text-sm">
                <p className="mb-2 font-semibold">Live preview (now)</p>
                <ul className="space-y-1">
                  {LOCALES.map((l) => (
                    <li key={l} lang={l} dir={LOCALE_META[l].dir}><bdi>{formatDate(now, l, s.datetime, { time: true })}</bdi></li>
                  ))}
                </ul>
              </div>
            </>
          )}
          {tab === "theme" && (
            <>
              <p className="rounded-lg bg-brand/10 px-3 py-2 text-sm">These settings change the <b>public website</b> for every visitor. Your own admin theme (Light/Dark/System in the top bar) is stored separately and never changes the public site.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Default mode for new visitors">
                  <select className={inp} value={s.theme.defaultMode} onChange={(e) => up("theme", { defaultMode: e.target.value as SiteSettings["theme"]["defaultMode"] })}>
                    <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
                  </select>
                </Field>
                <span />
                {(["light", "dark"] as const).map((m) => (
                  <fieldset key={m} className="space-y-3 rounded-xl border border-line p-3">
                    <legend className="px-1 text-sm font-semibold capitalize">{m} mode</legend>
                    {(["primary", "accent"] as const).map((c) => (
                      <label key={c} className="flex items-center justify-between gap-3 text-sm">
                        <span className="capitalize">{c} colour</span>
                        <span className="flex items-center gap-2">
                          <input type="color" value={s.theme[m][c]} onChange={(e) => up("theme", { [m]: { ...s.theme[m], [c]: e.target.value } })} className="size-9 cursor-pointer rounded border border-line bg-transparent" />
                          <code dir="ltr" className="text-xs">{s.theme[m][c]}</code>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                ))}
                <Field label="Header appearance">
                  <select className={inp} value={s.theme.headerStyle} onChange={(e) => up("theme", { headerStyle: e.target.value as "surface" | "brand" })}>
                    <option value="surface">Surface (white / dark)</option><option value="brand">Brand colour</option>
                  </select>
                </Field>
                <Field label="Footer appearance">
                  <select className={inp} value={s.theme.footerStyle} onChange={(e) => up("theme", { footerStyle: e.target.value as "surface" | "brand" })}>
                    <option value="brand">Brand (deep green)</option><option value="surface">Surface</option>
                  </select>
                </Field>
              </div>
            </>
          )}
          {tab === "admission" && (
            <label className="flex items-center gap-3">
              <input type="checkbox" className="size-5 accent-[var(--brand)]" checked={s.admission.open} onChange={(e) => up("admission", { open: e.target.checked })} />
              <span>Accept online interview applications</span>
            </label>
          )}
          <Msg msg={msg} />
          <button className={btn} disabled={pending} onClick={save}>{dict.admin.save}</button>
        </div>
      </Card>
    </div>
  );
}
