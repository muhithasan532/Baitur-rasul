import type { Metadata } from "next";
import { LOCALE_META } from "@/i18n/config";
import { getDict } from "@/i18n/dictionaries";
import { DEFAULT_DATE_SETTINGS } from "@/lib/datetime";
import { I18nProvider } from "@/components/I18nProvider";
import { themeScript } from "@/lib/theme-script";
import { getAdminLocale } from "@/server/admin";
import "../globals.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin | Baitur Rasul", robots: { index: false, follow: false } };

export default async function AdminRoot({ children }: { children: React.ReactNode }) {
  const locale = await getAdminLocale();
  const meta = LOCALE_META[locale];
  return (
    <html lang={meta.htmlLang} dir={meta.dir} data-app="admin" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap"
        />
        {/* Admin theme preference is stored under its own key and never affects the public website. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript("br-admin-theme", "system") }} />
      </head>
      <body>
        <I18nProvider locale={locale} dict={getDict(locale)} dateSettings={DEFAULT_DATE_SETTINGS}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
