import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LOCALES, LOCALE_META, isLocale, t3, type Locale } from "@/i18n/config";
import { getDict } from "@/i18n/dictionaries";
import { getSettings } from "@/server/settings";
import { getNav } from "@/server/content";
import { I18nProvider } from "@/components/I18nProvider";
import { themeScript } from "@/lib/theme-script";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { siteUrl } from "@/lib/utils";
import "../../globals.css";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const s = await getSettings();
  const name = t3(s.site.name, locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: name, template: `%s | ${name}` },
    icons: {
      icon: [{ url: s.site.faviconUrl || "/brand/icon.png", sizes: "512x512", type: "image/png" }],
      shortcut: s.site.faviconUrl || "/brand/icon.png",
      apple: "/brand/apple-icon.png",
    },
    openGraph: { siteName: name, type: "website" },
    robots: { index: true, follow: true },
  };
}

const hex = /^#[0-9a-fA-F]{3,8}$/;
function readable(hexColor: string) {
  const h = hexColor.replace("#", "");
  const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#08241a" : "#ffffff";
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const meta = LOCALE_META[locale];
  const dict = getDict(locale);
  const [settings, headerNav, footerNav] = await Promise.all([getSettings(), getNav("header", locale), getNav("footer", locale)]);
  const { light, dark } = settings.theme;
  const css =
    (hex.test(light.primary) ? `:root{--brand:${light.primary};--brand-fg:${readable(light.primary)};--brand-soft:color-mix(in srgb,${light.primary} 12%,var(--surface))}` : "") +
    (hex.test(light.accent) ? `:root{--accent:${light.accent}}` : "") +
    (hex.test(dark.primary) ? `.dark{--brand:${dark.primary};--brand-fg:${readable(dark.primary)};--brand-soft:color-mix(in srgb,${dark.primary} 16%,var(--surface))}` : "") +
    (hex.test(dark.accent) ? `.dark{--accent:${dark.accent}}` : "");

  return (
    <html lang={meta.htmlLang} dir={meta.dir} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Cormorant+Garamond:wght@500;600;700&family=Hind+Siliguri:wght@300;400;500;600;700&family=Noto+Serif+Bengali:wght@500;600;700&family=Noto+Sans+Arabic:wght@400;500;600&family=Amiri:wght@400;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript("br-theme", settings.theme.defaultMode) }} />
        {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      </head>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider locale={locale} dict={dict} dateSettings={settings.datetime}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[200] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg">
            {dict.common.skip}
          </a>
          <SiteHeader
            name={t3(settings.site.name, locale)}
            tagline={t3(settings.site.tagline, locale)}
            logoUrl={settings.site.logoUrl}
            logoDarkUrl={settings.site.logoDarkUrl}
            nav={headerNav}
            headerStyle={settings.theme.headerStyle}
            defaultTheme={settings.theme.defaultMode}
          />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter locale={locale} dict={dict} settings={settings} nav={footerNav} programsNav={[]} />
        </I18nProvider>
      </body>
    </html>
  );
}
