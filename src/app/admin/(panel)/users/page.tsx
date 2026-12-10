import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { roles, users } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { getAdminLocale } from "@/server/admin";
import { formatDate } from "@/lib/datetime";
import { PageTitle, Card } from "@/components/admin/ui";
import { UsersManager } from "@/components/admin/UsersManager";

export default async function UsersPage() {
  const me = await requireUser("users.manage");
  const [settings, locale] = await Promise.all([getSettings(), getAdminLocale()]);
  const rows = await db
    .select({ id: users.id, name: users.name, email: users.email, active: users.active, lastLoginAt: users.lastLoginAt, roleKey: roles.key })
    .from(users)
    .innerJoin(roles, eq(roles.id, users.roleId))
    .orderBy(asc(users.id));
  const roleRows = await db.select().from(roles).orderBy(asc(roles.id));
  return (
    <>
      <PageTitle title="Users & roles" sub="Role-based access: each role grants a fixed set of permissions." />
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {roleRows.map((r) => (
          <Card key={r.id} className="!p-4">
            <p className="font-semibold">{r.name}</p>
            <p className="mt-1 text-xs text-muted">{r.description}</p>
            <p dir="ltr" className="mt-2 text-[11px] leading-relaxed text-muted">{r.permissions.join(" · ")}</p>
          </Card>
        ))}
      </div>
      <UsersManager
        meId={me.id}
        roles={roleRows.map((r) => ({ key: r.key, name: r.name }))}
        users={rows.map((u) => ({ id: u.id, name: u.name, email: u.email, roleKey: u.roleKey, active: u.active, lastLogin: u.lastLoginAt ? formatDate(u.lastLoginAt, locale, settings.datetime, { time: true, calendar: "gregorian", style: "medium" }) : "—" }))}
      />
    </>
  );
}
