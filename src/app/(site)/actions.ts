"use server";

import { isLocale } from "@/i18n/config";
import { createApplication, type SubmitResult } from "@/server/applications";
import { getSettings } from "@/server/settings";
import { getClientIp, rateLimit } from "@/server/security";
import { logAudit } from "@/server/audit";

export async function submitApplication(values: unknown, locale: string): Promise<SubmitResult> {
  const loc = isLocale(locale) ? locale : "bn";
  const settings = await getSettings();
  if (!settings.admission.open) return { ok: false, errors: { _form: "closed" } };
  const ip = await getClientIp();
  if (!rateLimit(`apply:${ip}`, 5, 60 * 60 * 1000)) return { ok: false, errors: { _form: "rate" } };
  const v = values as Record<string, unknown> | null;
  if (v && typeof v.website === "string" && v.website !== "") {
    // Honeypot filled: pretend success without storing anything.
    return { ok: true, reference: "BR-0000-SPAM00" };
  }
  const res = await createApplication(values, loc);
  if (res.ok) await logAudit("application.submit", "application", res.reference, { locale: loc }, null);
  return res;
}
