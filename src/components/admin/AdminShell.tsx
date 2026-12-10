"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell, CalendarDays, FileDown, FileText, GraduationCap, Image as ImageIcon, Images, Inbox, Languages, LayoutDashboard,
  LogOut, Menu, Newspaper, ScrollText, Settings, Users, X, ExternalLink, PanelTop,
} from "lucide-react";
import { useI18n } from "@/components/I18nProvider";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { LOCALES, LOCALE_META, ADMIN_LOCALE_COOKIE, type Locale } from "@/i18n/config";
import { logoutAction } from "@/app/admin/actions";
import { cn } from "@/lib/utils";

const ICONS = { dashboard: LayoutDashboard, pages: FileText, news: Newspaper, notices: Bell, events: CalendarDays, programs: GraduationCap, applications: Inbox, media: ImageIcon, gallery: Images, documents: FileDown, navigation: PanelTop, settings: Settings, users: Users, audit: ScrollText, translations: Languages };
export type AdminNavItem = { href: string; label: string; icon: keyof typeof ICONS };
export type AdminNavGroup = { title: string; items: AdminNavItem[] };

export function AdminShell({ groups, user, siteName, children }: { groups: AdminNavGroup[]; user: { name: string; role: string }; siteName: string; children: ReactNode }) {
  const { dict, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const nav = (
    <nav aria-label="Admin" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.title}</p>
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = ICONS[it.icon];
              const active = it.href === "/admin" ? pathname === "/admin" : pathname.startsWith(it.href);
              return (
                <li key={it.href}>
                  <Link href={it.href} onClick={() => setOpen(false)} className={cn("flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-surface-2", active && "bg-brand/10 text-brand")} aria-current={active ? "page" : undefined}>
                    <Icon className="size-4 shrink-0" aria-hidden />
                    {it.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-dvh">
      <aside className="no-print sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-line bg-surface lg:flex">
        <div className="border-b border-line px-5 py-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand">CMS</p>
          <p className="font-bold leading-tight">{siteName}</p>
        </div>
        {nav}
      </aside>
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-bold">{siteName}</p>
              <button onClick={() => setOpen(false)} aria-label={dict.common.close} className="grid size-8 place-items-center rounded-lg hover:bg-surface-2"><X className="size-4" /></button>
            </div>
            {nav}
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur">
          <button className="grid size-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setOpen(true)} aria-label={dict.common.menu}><Menu className="size-4" /></button>
          <div className="ms-auto flex items-center gap-2">
            <select
              aria-label={dict.admin.adminLanguage}
              value={locale}
              onChange={(e) => {
                document.cookie = `${ADMIN_LOCALE_COOKIE}=${e.target.value}; path=/; max-age=31536000; samesite=lax`;
                router.refresh();
              }}
              className="h-9 rounded-lg border border-line bg-surface px-2 text-sm"
            >
              {LOCALES.map((l: Locale) => (
                <option key={l} value={l}>{LOCALE_META[l].name}</option>
              ))}
            </select>
            <ThemeSwitcher storageKey="br-admin-theme" defaultMode="system" labels={{ theme: dict.common.theme, light: dict.common.light, dark: dict.common.dark, system: dict.common.system }} />
            <Link href="/" target="_blank" className="hidden h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:border-brand sm:inline-flex"><ExternalLink className="size-3.5" />{dict.admin.viewSite}</Link>
            <div className="hidden text-end text-xs leading-tight sm:block">
              <p className="font-semibold">{user.name}</p>
              <p className="text-muted">{user.role}</p>
            </div>
            <form action={logoutAction}>
              <button className="grid size-9 place-items-center rounded-lg border border-line hover:border-danger hover:text-danger" aria-label={dict.admin.logout} title={dict.admin.logout}><LogOut className="size-4 rtl:rotate-180" /></button>
            </form>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
