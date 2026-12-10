import Link from "next/link";
import { MapPin } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { t3 } from "@/i18n/config";
import type { Dict } from "@/i18n/dictionaries";
import type { SiteSettings } from "@/server/settings";
import type { NavNode } from "@/server/content";
import { ContactList, Container, mapLinks } from "./Parts";
import { localePath } from "@/lib/utils";

export function SiteFooter({ locale, dict, settings, nav, programsNav }: { locale: Locale; dict: Dict; settings: SiteSettings; nav: NavNode[]; programsNav: NavNode[] }) {
  const s = settings.social;
  const socials = [
    { href: s.facebook, label: "Facebook" },
    { href: s.youtube, label: "YouTube" },
    { href: s.twitter, label: "X / Twitter" },
    { href: s.instagram, label: "Instagram" },
  ].filter((x) => x.href);
  const links = mapLinks(settings, locale);
  const name = t3(settings.site.name, locale);
  const year = new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : locale === "bn" ? "bn-BD" : "en-GB", { year: "numeric", timeZone: settings.datetime.timezone, ...(settings.datetime.numerals === "latin" ? {} : {}) }).format(new Date());
  const dark = settings.theme.footerStyle === "brand";
  return (
    <footer className={dark ? "relative border-t-2 border-accent/60 bg-[#08261b] text-white/85 dark:bg-[#061510]" : "border-t border-line bg-surface"}>
      <Container className="relative grid gap-12 py-16 md:grid-cols-[1.5fr_1fr_1.2fr]">
        <div>
          <div className="flex items-center gap-3.5">
            <span className="grid size-[52px] shrink-0 place-items-center rounded-full bg-white p-1 ring-1 ring-accent/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={settings.site.logoUrl} alt="" width={44} height={44} className="size-full rounded-full object-contain" />
            </span>
            <p className="font-display text-2xl font-bold leading-tight">{name}</p>
          </div>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/70">{t3(settings.site.tagline, locale)}</p>
          {socials.length > 0 && (
            <ul className="mt-5 flex gap-2" aria-label={dict.footer.follow}>
              {socials.map(({ href, label }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
                    <bdi>{label}</bdi>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label={dict.footer.links}>
          <h2 className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#e6c88f]">{dict.footer.links}</h2>
          <ul className="space-y-2.5 text-sm">
            {[...nav, ...programsNav].map((n) => (
              <li key={n.id}>
                <Link href={localePath(locale, n.href)} className="opacity-85 hover:underline hover:opacity-100">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h2 className="mb-5 text-sm font-semibold uppercase tracking-[0.18em] text-[#e6c88f]">{dict.footer.contact}</h2>
          <div className={dark ? "[&_.text-muted]:text-white/60 [&_span.grid]:bg-white/10 [&_span.grid]:text-white" : ""}>
            <ContactList settings={settings} locale={locale} dict={dict} />
          </div>
          <a href={links.google} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
            <MapPin className="size-4" aria-hidden /> {dict.common.openInMaps}
          </a>
        </div>
      </Container>
      <div className={dark ? "relative border-t border-white/10" : "border-t border-line"}>
        <Container className="flex flex-wrap items-center justify-between gap-2 py-5 text-xs opacity-70">
          <p>
            © <bdi>{year}</bdi> {name}. {dict.common.rights}
          </p>
          <p>{dict.common.demoNotice}</p>
        </Container>
      </div>
    </footer>
  );
}
