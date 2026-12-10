import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { PageTitle } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsPage() {
  await requireUser("settings.manage");
  const settings = await getSettings();
  return (
    <>
      <PageTitle title="Settings" sub="Branding, contact details, map, calendar/time zone and public theme." />
      <SettingsForm initial={settings} />
    </>
  );
}
