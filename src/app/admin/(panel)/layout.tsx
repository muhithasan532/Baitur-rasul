import { requireUser, can } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { getAdminLocale } from "@/server/admin";
import { getDict } from "@/i18n/dictionaries";
import { t3 } from "@/i18n/config";
import { I18nProvider } from "@/components/I18nProvider";
import { AdminShell, type AdminNavGroup } from "@/components/admin/AdminShell";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [settings, locale] = await Promise.all([getSettings(), getAdminLocale()]);
  const dict = getDict(locale);
  const a = dict.admin;
  const groups: AdminNavGroup[] = [
    { title: a.dashboard, items: [{ href: "/admin", label: a.dashboard, icon: "dashboard" as const }] },
    {
      title: a.content,
      items: [
        can(user, "pages.manage") && { href: "/admin/pages", label: a.pages, icon: "pages" as const },
        can(user, "content.manage") && { href: "/admin/content/news", label: a.news, icon: "news" as const },
        can(user, "content.manage") && { href: "/admin/content/notice", label: a.notices, icon: "notices" as const },
        can(user, "content.manage") && { href: "/admin/content/event", label: a.events, icon: "events" as const },
        can(user, "content.manage") && { href: "/admin/content/program", label: a.programs, icon: "programs" as const },
        can(user, "content.manage") && { href: "/admin/gallery", label: a.gallery, icon: "gallery" as const },
        can(user, "content.manage") && { href: "/admin/documents", label: a.documents, icon: "documents" as const },
        can(user, "media.manage") && { href: "/admin/media", label: a.media, icon: "media" as const },
        can(user, "navigation.manage") && { href: "/admin/navigation", label: a.navigation, icon: "navigation" as const },
        { href: "/admin/translations", label: a.translations, icon: "translations" as const },
      ].filter(Boolean) as AdminNavGroup["items"],
    },
    {
      title: a.applications,
      items: [can(user, "applications.view") && { href: "/admin/applications", label: a.applications, icon: "applications" as const }].filter(Boolean) as AdminNavGroup["items"],
    },
    {
      title: a.system,
      items: [
        can(user, "settings.manage") && { href: "/admin/settings", label: a.settings, icon: "settings" as const },
        can(user, "users.manage") && { href: "/admin/users", label: a.users, icon: "users" as const },
        can(user, "audit.view") && { href: "/admin/audit", label: a.audit, icon: "audit" as const },
      ].filter(Boolean) as AdminNavGroup["items"],
    },
  ].filter((g) => g.items.length);
  return (
    <I18nProvider locale={locale} dict={dict} dateSettings={settings.datetime}>
      <AdminShell groups={groups} user={{ name: user.name, role: user.roleName }} siteName={t3(settings.site.name, locale) || "Baitur Rasul"}>
        {children}
      </AdminShell>
    </I18nProvider>
  );
}
