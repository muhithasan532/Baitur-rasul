import { asc } from "drizzle-orm";
import { db } from "@/db";
import { navItems } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { PageTitle } from "@/components/admin/ui";
import { NavigationEditor, type NavInit } from "@/components/admin/ListEditors";

export default async function NavigationAdmin() {
  await requireUser("navigation.manage");
  const rows = await db.select().from(navItems).orderBy(asc(navItems.sortOrder), asc(navItems.id));
  const map = (menu: string): NavInit[] => rows.filter((r) => r.menu === menu).map((r) => ({ id: r.id, label: r.label, href: r.href, visible: r.visible, parentId: r.parentId }));
  return (
    <>
      <PageTitle title="Navigation" sub="Menu labels are translated per language. Items under a parent appear in its dropdown." />
      <NavigationEditor header={map("header")} footer={map("footer")} />
    </>
  );
}
