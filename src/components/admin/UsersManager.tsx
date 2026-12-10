"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createUser, updateUser } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { Card, Field, TableWrap, btn, btnGhost, inp } from "./ui";
import { Msg, useRun } from "./bits";
import { Ltr } from "@/components/LocalDate";

type U = { id: number; name: string; email: string; roleKey: string; active: boolean; lastLogin: string };
type R = { key: string; name: string };

function Row({ u, roles, me }: { u: U; roles: R[]; me: boolean }) {
  const router = useRouter();
  const { dict } = useI18n();
  const { pending, msg, run } = useRun();
  const [pw, setPw] = useState("");
  return (
    <tr>
      <td><b>{u.name}</b><div className="text-xs text-muted"><Ltr>{u.email}</Ltr></div></td>
      <td>
        <select className={`${inp} w-44`} defaultValue={u.roleKey} disabled={me || pending} onChange={(e) => run(() => updateUser(u.id, { roleKey: e.target.value }), dict.admin.saved, () => router.refresh())} aria-label={dict.admin.role}>
          {roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
        </select>
      </td>
      <td>
        <label className="flex items-center gap-2"><input type="checkbox" className="size-4 accent-[var(--brand)]" defaultChecked={u.active} disabled={me || pending} onChange={(e) => run(() => updateUser(u.id, { active: e.target.checked }), dict.admin.saved, () => router.refresh())} /> {dict.admin.active}</label>
      </td>
      <td className="text-muted"><bdi>{u.lastLogin}</bdi></td>
      <td>
        <div className="flex items-center gap-2">
          <input type="password" autoComplete="new-password" dir="ltr" placeholder="New password (12+)" className={`${inp} w-44`} value={pw} onChange={(e) => setPw(e.target.value)} />
          <button className={btnGhost} disabled={pending || pw.length < 12} onClick={() => run(() => updateUser(u.id, { password: pw }), "Password updated", () => setPw(""))}>Reset</button>
        </div>
        <Msg msg={msg} />
      </td>
    </tr>
  );
}

export function UsersManager({ users, roles, meId }: { users: U[]; roles: R[]; meId: number }) {
  const router = useRouter();
  const { pending, msg, run } = useRun();
  const [f, setF] = useState({ name: "", email: "", password: "", roleKey: "editor" });
  return (
    <div className="space-y-6">
      <TableWrap>
        <thead><tr><th>User</th><th>Role</th><th>Status</th><th>Last sign-in</th><th>Password</th></tr></thead>
        <tbody>{users.map((u) => <Row key={u.id} u={u} roles={roles} me={u.id === meId} />)}</tbody>
      </TableWrap>
      <Card title="Add user">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Name"><input className={inp} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label="Email"><input dir="ltr" type="email" className={inp} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <Field label="Initial password (12+ chars)"><input dir="ltr" type="password" autoComplete="new-password" className={inp} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
          <Field label="Role">
            <select className={inp} value={f.roleKey} onChange={(e) => setF({ ...f, roleKey: e.target.value })}>
              {roles.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
            </select>
          </Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button className={btn} disabled={pending} onClick={() => run(() => createUser(f), "User created", () => { setF({ name: "", email: "", password: "", roleKey: "editor" }); router.refresh(); })}>Create user</button>
          <Msg msg={msg} />
        </div>
      </Card>
    </div>
  );
}
