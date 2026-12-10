"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { cn, isExternal, localePath } from "@/lib/utils";

export type HeaderNavItem = { id: number; label: string; href: string; children: HeaderNavItem[] };
export type HeaderNav = HeaderNavItem[];

export function SiteHeader({
  name,
  tagline,
  logoUrl,
  logoDarkUrl,
  nav,
  defaultTheme,
}: {
  name: string;
  tagline: string;
  logoUrl: string;
  logoDarkUrl: string;
  nav: HeaderNav;
  headerStyle?: "surface" | "brand";
  defaultTheme: "light" | "dark" | "system";
}) {
  const { locale, dict } = useI18n();
  const pathname = usePathname();
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobile(false);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const href = (h: string) => localePath(locale, h);
  const active = (h: string) => {
    const p = href(h);
    return pathname === p || (h !== "/" && pathname.startsWith(p + "/"));
  };
  const ext = (h: string) => (isExternal(h) ? { target: "_blank", rel: "noopener noreferrer" } : {});
  const pill = (on: boolean) =>
    cn(
      "flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-[13px] font-medium transition-all xl:px-3 xl:text-sm",
      on ? "bg-brand text-brand-fg" : "text-fg/80 hover:bg-surface-2 hover:text-fg",
    );

  return (
    <header className="sticky top-0 z-50 transition-all duration-300">
      <div
        className={cn(
          "border-b transition-all duration-300",
          scrolled ? "border-line/60 bg-surface/75 shadow-lg backdrop-blur-xl saturate-150" : "glass border-transparent",
        )}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link href={href("/")} className="flex min-w-0 items-center gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white p-1 ring-1 ring-accent/30 shadow-card sm:size-14">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt="" width={48} height={48} className="size-full rounded-full object-contain dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoDarkUrl || logoUrl} alt="" width={48} height={48} className="hidden size-full rounded-full object-contain dark:block" />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="line-clamp-2 block text-base font-bold leading-snug sm:text-lg xl:text-xl">{name}</span>
              <span className="mt-0.5 block truncate text-xs text-muted sm:text-sm">{tagline}</span>
            </span>
          </Link>

          <nav aria-label="Main" className="ml-auto hidden items-center gap-0.5 lg:flex">
            {nav.map((item) => (
              <div key={item.id} className="group relative flex shrink-0">
                <Link href={href(item.href)} className={pill(active(item.href))} {...ext(item.href)}>
                  {item.label}
                  {item.children.length > 0 && <ChevronDown className="size-3.5 opacity-60" aria-hidden />}
                </Link>
                {item.children.length > 0 && (
                  <ul className="invisible absolute start-0 top-full z-50 mt-2 flex w-60 translate-y-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface p-1.5 text-fg opacity-0 shadow-card transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    {item.children.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={href(c.href)}
                          className={cn(
                            "block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors hover:bg-surface-2",
                            active(c.href) && "bg-brand-soft font-semibold text-brand",
                          )}
                        >
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            <Link
              href={href("/admission/apply")}
              className="ms-1 shrink-0 rounded-full bg-accent px-3 py-2 text-xs font-bold text-[#2b1f07] transition-colors hover:bg-[#d4ac5c] xl:px-4 xl:text-sm"
            >
              {dict.common.applyNow}
            </Link>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <ThemeSwitcher
                storageKey="br-theme"
                defaultMode={defaultTheme}
                variant="toggle"
                labels={{ theme: dict.common.theme, light: dict.common.light, dark: dict.common.dark }}
              />
              <LanguageSwitcher locale={locale} label={dict.common.language} iconOnly />
            </div>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-full border border-line bg-surface/70 text-fg transition-colors hover:bg-brand hover:text-brand-fg lg:hidden"
              onClick={() => setMobile((v) => !v)}
              aria-expanded={mobile}
              aria-controls="mobile-nav"
              aria-label={dict.common.menu}
            >
              {mobile ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        {mobile && (
          <nav id="mobile-nav" className="max-h-[80vh] overflow-y-auto border-t border-line bg-surface/95 px-4 py-3 backdrop-blur-xl lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-line pb-3">
              <ThemeSwitcher
                storageKey="br-theme"
                defaultMode={defaultTheme}
                variant="toggle"
                labels={{ theme: dict.common.theme, light: dict.common.light, dark: dict.common.dark }}
              />
              <LanguageSwitcher locale={locale} label={dict.common.language} />
            </div>
            {nav.map((item) => (
              <div key={item.id}>
                <Link
                  href={href(item.href)}
                  className={cn(
                    "mt-1 block rounded-2xl px-4 py-3 text-base font-semibold transition-colors hover:bg-surface-2",
                    active(item.href) && "bg-brand text-brand-fg",
                  )}
                >
                  {item.label}
                </Link>
                {item.children.length > 0 && (
                  <div className="ms-3 border-s border-line ps-2">
                    {item.children.map((c) => (
                      <Link
                        key={c.id}
                        href={href(c.href)}
                        className="mt-1 block rounded-xl px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                      >
                        {c.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <Link
              href={href("/admission/apply")}
              className="mt-3 block rounded-full bg-accent px-5 py-3 text-center text-sm font-bold text-[#2b1f07]"
            >
              {dict.common.applyNow}
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
