import { redirect } from "next/navigation";
import { hasAnyUser } from "@/server/auth";
import { SetupForm } from "@/components/admin/AuthForms";

export default async function SetupPage() {
  if (await hasAnyUser()) redirect("/admin/login");
  return (
    <div className="pattern-star-soft grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-7 shadow-lg">
        <h1 className="mb-1 text-xl font-bold">First-time setup</h1>
        <p className="mb-6 text-sm text-muted">
          Create the initial Super Admin account. This page is only available while no users exist.
          {process.env.ADMIN_SETUP_TOKEN ? " A setup token is required (ADMIN_SETUP_TOKEN)." : " Set ADMIN_SETUP_TOKEN in the environment to require a token on public servers."}
        </p>
        <SetupForm needsToken={!!process.env.ADMIN_SETUP_TOKEN} />
      </div>
    </div>
  );
}
