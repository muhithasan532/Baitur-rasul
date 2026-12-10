import { redirect } from "next/navigation";
import { getCurrentUser, hasAnyUser } from "@/server/auth";
import { LoginForm } from "@/components/admin/AuthForms";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin");
  if (!(await hasAnyUser())) redirect("/admin/setup");
  return (
    <div className="pattern-star-soft grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-7 shadow-lg">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo.jpg" alt="" width={56} height={56} className="mx-auto mb-4 size-14 rounded-xl bg-white object-contain p-0.5" />
        <h1 className="mb-1 text-center text-xl font-bold">Baitur Rasul CMS</h1>
        <p className="mb-6 text-center text-sm text-muted">Administration</p>
        <LoginForm />
      </div>
    </div>
  );
}
