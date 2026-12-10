"use client";

import { useActionState } from "react";
import { loginAction, setupAction, type AuthState } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { btn, inp } from "./ui";

const initial: AuthState = {};

export function LoginForm() {
  const { dict } = useI18n();
  const [state, action, pending] = useActionState(loginAction, initial);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{dict.admin.email}</span>
        <input name="email" type="email" required autoComplete="username" dir="ltr" className={inp} />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{dict.admin.password}</span>
        <input name="password" type="password" required autoComplete="current-password" dir="ltr" className={inp} />
      </label>
      {state.error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className={`${btn} w-full`}>{dict.admin.signIn}</button>
    </form>
  );
}

export function SetupForm({ needsToken }: { needsToken: boolean }) {
  const [state, action, pending] = useActionState(setupAction, initial);
  return (
    <form action={action} className="space-y-4">
      {needsToken && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Setup token (ADMIN_SETUP_TOKEN)</span>
          <input name="token" type="password" required dir="ltr" className={inp} />
        </label>
      )}
      <label className="block"><span className="mb-1 block text-sm font-medium">Name</span><input name="name" required autoComplete="name" className={inp} /></label>
      <label className="block"><span className="mb-1 block text-sm font-medium">Email</span><input name="email" type="email" required autoComplete="username" dir="ltr" className={inp} /></label>
      <label className="block"><span className="mb-1 block text-sm font-medium">Password (min. 12 characters)</span><input name="password" type="password" required minLength={12} autoComplete="new-password" dir="ltr" className={inp} /></label>
      <label className="block"><span className="mb-1 block text-sm font-medium">Confirm password</span><input name="confirm" type="password" required minLength={12} autoComplete="new-password" dir="ltr" className={inp} /></label>
      {state.error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{state.error}</p>}
      <button disabled={pending} className={`${btn} w-full`}>Create Super Admin</button>
    </form>
  );
}
